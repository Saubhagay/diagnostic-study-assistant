import os
import re
from typing import List, Dict, Any, Optional
import pymupdf  # PyMuPDF
import pypdf
import chromadb
from chromadb.api.types import Documents, EmbeddingFunction, Embeddings
from sklearn.feature_extraction.text import HashingVectorizer

CHROMA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "storage", "chroma_db")
os.makedirs(CHROMA_DIR, exist_ok=True)

# Custom offline embedding function using normalized hashing vectorizer
class FastLocalEmbeddingFunction(EmbeddingFunction):
    def __init__(self, n_features: int = 384):
        self.vectorizer = HashingVectorizer(
            n_features=n_features,
            norm="l2",
            alternate_sign=False,
            ngram_range=(1, 2)
        )

    def __call__(self, input: Documents) -> Embeddings:
        if not input:
            return []
        matrix = self.vectorizer.transform(input)
        return matrix.toarray().tolist()

    @staticmethod
    def name() -> str:
        return "fast_local_embedding_function"

local_embedding_function = FastLocalEmbeddingFunction(n_features=384)


# Initialize persistent ChromaDB client
chroma_client = chromadb.PersistentClient(path=CHROMA_DIR)


def get_user_collection(user_id: int):
    """
    Get or create a dedicated, isolated ChromaDB collection for the student.
    """
    collection_name = f"student_materials_user_{user_id}"
    return chroma_client.get_or_create_collection(
        name=collection_name,
        embedding_function=local_embedding_function,
        metadata={"hnsw:space": "cosine"}
    )


def reset_user_collection(user_id: int):
    """
    Delete a user's ChromaDB collection for fresh indexing.
    """
    collection_name = f"student_materials_user_{user_id}"
    try:
        chroma_client.delete_collection(name=collection_name)
    except Exception:
        pass




def extract_text_from_pdf(file_path: str) -> List[Dict[str, Any]]:
    """
    Extract text page-by-page from a PDF file using PyMuPDF (with fallback to pypdf).
    Returns list of {"page_number": int, "text": str}.
    """
    pages_data = []

    # Try PyMuPDF first (fast and retains layout well)
    try:
        doc = pymupdf.open(file_path)
        for page_idx in range(len(doc)):
            page = doc[page_idx]
            text = page.get_text("text").strip()
            pages_data.append({
                "page_number": page_idx + 1,
                "text": text
            })
        doc.close()
        if pages_data and any(p["text"] for p in pages_data):
            return pages_data
    except Exception as e:
        print(f"[Ingestion] PyMuPDF failed for {file_path}: {e}. Falling back to pypdf.")

    # Fallback to pypdf
    try:
        reader = pypdf.PdfReader(file_path)
        pages_data = []
        for page_idx, page in enumerate(reader.pages):
            text = page.extract_text() or ""
            pages_data.append({
                "page_number": page_idx + 1,
                "text": text.strip()
            })
        return pages_data
    except Exception as e:
        print(f"[Ingestion] pypdf failed for {file_path}: {e}")
        return pages_data


def extract_text_from_txt(file_path: str) -> List[Dict[str, Any]]:
    """
    Extract text from plain text or markdown files, treating logical sections
    or 40-line blocks as virtual pages.
    """
    pages_data = []
    try:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read()

        # Split into virtual pages of roughly 2500 characters
        page_size = 2500
        for i in range(0, max(len(content), 1), page_size):
            page_text = content[i : i + page_size].strip()
            pages_data.append({
                "page_number": (i // page_size) + 1,
                "text": page_text
            })
    except Exception as e:
        print(f"[Ingestion] Error reading text file {file_path}: {e}")
    return pages_data


def chunk_text_with_metadata(
    pages_data: List[Dict[str, Any]],
    filename: str,
    doc_type: str,
    user_id: int,
    chunk_size: int = 650,
    chunk_overlap: int = 120
) -> List[Dict[str, Any]]:
    """
    Split page text into overlapping chunks and attach rich citation metadata.
    Chunk size: ~650 characters with ~120 characters overlap as per design specifications.
    """
    chunks = []
    step = chunk_size - chunk_overlap
    chunk_counter = 0

    for p_info in pages_data:
        page_num = p_info["page_number"]
        page_text = p_info["text"]
        if not page_text or len(page_text.strip()) < 15:
            continue

        # Clean excess whitespaces
        cleaned_text = re.sub(r'\s+', ' ', page_text).strip()

        # Detect prospective section heading from the start of the page
        lines = [line.strip() for line in page_text.split("\n") if line.strip()]
        detected_heading = lines[0][:80] if lines else f"Page {page_num}"

        for i in range(0, len(cleaned_text), step):
            chunk_text = cleaned_text[i : i + chunk_size].strip()
            if len(chunk_text) < 40:
                continue

            chunk_id = f"u{user_id}_{filename.replace(' ', '_')}_p{page_num}_c{chunk_counter}"
            chunk_counter += 1

            chunks.append({
                "id": chunk_id,
                "text": chunk_text,
                "metadata": {
                    "user_id": str(user_id),
                    "filename": filename,
                    "doc_type": doc_type,  # "syllabus", "notes", or "past_paper"
                    "page": int(page_num),
                    "section": detected_heading,
                    "citation": f"{filename}, Page {page_num}"
                }
            })

    return chunks


def process_and_index_document(
    file_path: str,
    filename: str,
    doc_type: str,
    user_id: int
) -> Dict[str, Any]:
    """
    Complete ingestion pipeline:
    1. Parse file (PDF or TXT)
    2. Extract pages
    3. Generate chunks with metadata
    4. Index in ChromaDB collection
    """
    ext = os.path.splitext(filename)[1].lower()
    if ext == ".pdf":
        pages = extract_text_from_pdf(file_path)
    else:
        pages = extract_text_from_txt(file_path)

    total_pages = len(pages)
    chunks = chunk_text_with_metadata(
        pages_data=pages,
        filename=filename,
        doc_type=doc_type,
        user_id=user_id
    )

    if not chunks:
        return {
            "total_pages": total_pages,
            "chunk_count": 0,
            "chunks": []
        }

    # Index into ChromaDB
    collection = get_user_collection(user_id)
    ids = [c["id"] for c in chunks]
    documents = [c["text"] for c in chunks]
    metadatas = [c["metadata"] for c in chunks]

    # ChromaDB accepts batches of up to ~500 items
    batch_size = 200
    for b_idx in range(0, len(chunks), batch_size):
        end_idx = b_idx + batch_size
        collection.upsert(
            ids=ids[b_idx:end_idx],
            documents=documents[b_idx:end_idx],
            metadatas=metadatas[b_idx:end_idx]
        )

    return {
        "total_pages": total_pages,
        "chunk_count": len(chunks),
        "chunks": chunks
    }
