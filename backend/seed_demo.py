import os
import json
import hashlib
from datetime import datetime, timedelta, timezone
import pymupdf  # to create sample PDF files programmatically!

from backend.database import init_db, SessionLocal, User, Document, Topic, QuizAttempt, RevisionPlan
from backend.ingestion import process_and_index_document, reset_user_collection
from backend.diagnostic import generate_adaptive_revision_plan

def utc_now():
    return datetime.now(timezone.utc)


STORAGE_UPLOADS = os.path.join(os.path.dirname(os.path.dirname(__file__)), "storage", "uploads")
os.makedirs(STORAGE_UPLOADS, exist_ok=True)


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def create_sample_pdf(file_path: str, pages_content: list[str]):
    """
    Creates a real, valid PDF file with text on each page using PyMuPDF.
    """
    doc = pymupdf.open()
    for text in pages_content:
        page = doc.new_page(width=595, height=842)  # Standard A4 size
        # Insert heading and text
        rect = pymupdf.Rect(50, 50, 545, 792)
        page.insert_textbox(rect, text, fontsize=11, fontname="helv", align=0)
    doc.save(file_path)
    doc.close()


def seed_all():
    print("[Seed] Initializing database tables...")
    init_db()
    db = SessionLocal()

    # 1. Clean or fetch demo user
    demo_email = "student@demo.com"
    existing_user = db.query(User).filter(User.email == demo_email).first()
    if existing_user:
        print("[Seed] Demo user already exists. Cleaning existing data for fresh seed...")
        db.delete(existing_user)
        db.commit()

    user = User(
        email=demo_email,
        password_hash=hash_password("demo123"),
        full_name="Alex Morgan",
        target_exam="Physics & Engineering Core Board Exam",
        daily_study_hours=2.5,
        days_to_exam=5,
        created_at=utc_now() - timedelta(days=7)
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    print(f"[Seed] Created demo user ID: {user.id} ({user.email})")

    # 2. Generate Realistic Sample PDFs
    # Sample A: Syllabus
    syllabus_pdf = os.path.join(STORAGE_UPLOADS, "Physics_Syllabus_2026.pdf")
    syllabus_pages = [
        """ENGINEERING PHYSICS SYLLABUS & TOPIC OUTLINE (2026)

Unit 1: Thermal Physics and Statistical Thermodynamics
1.1 Zeroth Law of Thermodynamics and Thermal Equilibrium
1.2 First Law of Thermodynamics: Internal Energy, Heat, and Boundary Work
1.3 Thermodynamic Processes: Isothermal, Adiabatic, Isobaric, and Isochoric
1.4 Second Law of Thermodynamics: Kelvin-Planck and Clausius Statements
1.5 Carnot Engine, Reversible Cycles, and Thermal Efficiency Limits
1.6 Concept of Entropy: Microscopic and Macroscopic Formulations

Unit 2: Electromagnetism and Maxwell Equations
2.1 Gauss's Law for Electricity and Magnetism
2.2 Faraday's Law of Electromagnetic Induction and Lenz's Law
2.3 Ampere-Maxwell Law and Displacement Current
2.4 Electromagnetic Wave Propagation in Free Space and Dielectrics

Unit 3: Modern Physics and Quantum Foundations
3.1 Photoelectric Effect, Work Function, and Stopping Potential
3.2 Compton Scattering and Photon Momentum
3.3 De Broglie Hypothesis and Wave-Particle Duality
3.4 One-Dimensional Time-Independent Schrödinger Equation
3.5 Particle in an Infinite Potential Well (Particle in a Box)
""",
        """SYLLABUS EXAMINATION SCHEME & WEIGHTAGE GUIDELINES

Assessment Pattern:
- Unit 1 (Thermodynamics): ~35% of total exam marks. Questions test conceptual adiabatic work and Carnot cycle calculations.
- Unit 2 (Electromagnetism): ~30% of total exam marks. Emphasizes Maxwell's displacement current and boundary conditions.
- Unit 3 (Quantum Mechanics): ~35% of total exam marks. Focuses on photoelectric equation derivations and infinite well wavefunctions.

Mandatory Learning Outcomes:
Students must cite standard formulations and demonstrate quantitative derivations of efficiency and energy eigenvalues.
"""
    ]
    create_sample_pdf(syllabus_pdf, syllabus_pages)

    # Sample B: Thermodynamics Notes
    thermo_notes_pdf = os.path.join(STORAGE_UPLOADS, "Thermodynamics_Lecture_Notes.pdf")
    thermo_pages = [
        """CHAPTER 1: THE FIRST LAW OF THERMODYNAMICS

The First Law of Thermodynamics is the principle of conservation of energy applied to thermodynamic systems. It states:
dQ = dU + dW

Where dQ is the heat added to the system, dU is the change in internal energy, and dW is the boundary work done by the system on its surroundings.
For an ideal gas undergoing a reversible quasi-static expansion, work is given by:
W = Integral(P dV)

Special Thermodynamic Processes:
1. Isothermal Process: Temperature remains strictly constant (T = const, dT = 0). For an ideal gas, internal energy depends solely on temperature, so dU = 0. Therefore, Q = W = nRT * ln(V2/V1).
2. Adiabatic Process: No heat transfer occurs across the boundary (dQ = 0). Thus, dW = -dU. Work is done entirely at the expense of internal energy. The governing relation is P * V^gamma = constant, where gamma is the heat capacity ratio Cp/Cv.
3. Isochoric (Constant Volume) Process: dV = 0, so work done dW = 0. All heat added increases internal energy: dQ = dU = n * Cv * dT.
4. Isobaric (Constant Pressure) Process: Pressure remains constant. Work done is W = P * (V2 - V1), and heat absorbed relates to enthalpy: dQ = n * Cp * dT.
""",
        """CHAPTER 2: THE SECOND LAW AND CARNOT EFFICIENCY

The Second Law of Thermodynamics dictates the direction of spontaneous physical processes and sets fundamental bounds on heat engine conversion.
Kelvin-Planck Statement: It is impossible for any device operating on a thermodynamic cycle to absorb heat from a single thermal reservoir and produce an equivalent amount of net mechanical work without rejecting waste heat.
Clausius Statement: It is impossible to construct a cyclic device whose sole effect is the transfer of heat from a cooler body to a warmer body without external work input.

The Carnot Cycle:
A theoretical ideal reversible thermodynamic cycle composed of four reversible stages:
1. Reversible Isothermal Expansion at hot reservoir temperature Th.
2. Reversible Adiabatic Expansion from Th to cold reservoir temperature Tc.
3. Reversible Isothermal Compression at Tc with heat rejection Qc.
4. Reversible Adiabatic Compression restoring the working substance to Th.

The maximum theoretical thermal efficiency of any heat engine operating between temperatures Th and Tc is given by Carnot's theorem:
eta_Carnot = 1 - (Tc / Th)
where temperatures Th and Tc must always be expressed in absolute Kelvin. No real irreversible engine can exceed this efficiency limit.
""",
        """CHAPTER 3: ENTROPY AND IRREVERSIBILITY

Entropy (S) is an extensive state function measuring microscopic disorder and system irreversibility.
For an internally reversible process between states A and B:
Delta S = Integral from A to B of (dQ_rev / T)

For any real, irreversible isolated system, the total entropy always increases:
Delta S_universe = Delta S_system + Delta S_surroundings >= 0
This is the Principle of Increase of Entropy.

In a T-S (Temperature vs Entropy) thermodynamic diagram:
- The area under a reversible process curve represents heat transfer Q = Integral(T dS).
- A reversible adiabatic process is strictly isentropic (Delta S = 0), represented as a vertical line on a T-S diagram.
- Real processes generate entropy due to internal frictions, unrestrained expansions, and finite temperature gradient heat transfers.
"""
    ]
    create_sample_pdf(thermo_notes_pdf, thermo_pages)

    # Sample C: Electromagnetism Notes
    em_notes_pdf = os.path.join(STORAGE_UPLOADS, "Electromagnetism_Core_Notes.pdf")
    em_pages = [
        """CHAPTER 4: MAXWELL'S EQUATIONS AND DISPLACEMENT CURRENT

Maxwell synthesized classical electromagnetism into four fundamental differential and integral equations:

1. Gauss's Law for Electricity:
The total electric flux through any closed surface is proportional to the enclosed electric charge:
Div(E) = rho / epsilon_0
Integral(E . dA) = Q_enclosed / epsilon_0

2. Gauss's Law for Magnetism:
Magnetic monopoles do not exist; magnetic field lines are always continuous closed loops:
Div(B) = 0
Integral(B . dA) = 0

3. Faraday's Law of Induction:
A time-varying magnetic field induces an electric field (electromotive force):
Curl(E) = - dB / dt
Lenz's Law ensures the induced current opposes the flux change that created it.

4. Ampere-Maxwell Law:
Ampere's original circulating law failed for time-dependent circuits (such as a charging capacitor). Maxwell introduced displacement current:
J_d = epsilon_0 * (dE / dt)
The complete Maxwell-Ampere equation is:
Curl(B) = mu_0 * J + mu_0 * epsilon_0 * (dE / dt)
This displacement current proves that changing electric fields generate circulating magnetic fields even in a vacuum.
""",
        """CHAPTER 5: ELECTROMAGNETIC WAVE PROPAGATION

Combining the curl of Faraday's Law and Ampere's Law in charge-free space yields the classical 3D electromagnetic wave equation:
Laplacian(E) = mu_0 * epsilon_0 * (d^2 E / dt^2)

The speed of electromagnetic radiation in free space is strictly determined by electrodynamic constants:
c = 1 / sqrt(mu_0 * epsilon_0) approximately 3.00 x 10^8 m/s

Characteristics of Plane EM Waves:
- E and B fields oscillate in phase and are perpendicular to each other, and perpendicular to the direction of propagation (Transverse wave).
- The ratio of electric to magnetic field amplitudes equals the speed of light:
E_0 / B_0 = c
- The Poynting vector S represents directional energy flux density (watts per square meter):
S = (1 / mu_0) * (E x B)
"""
    ]
    create_sample_pdf(em_notes_pdf, em_pages)

    # Sample D: Quantum Notes
    quantum_notes_pdf = os.path.join(STORAGE_UPLOADS, "Quantum_Mechanics_Notes.pdf")
    quantum_pages = [
        """CHAPTER 6: PHOTOELECTRIC EFFECT AND THE PHOTON

In 1905, Albert Einstein explained the photoelectric phenomenon using Planck's quantum hypothesis:
Light consists of discrete energy packets called photons, each carrying quantized energy:
E = h * nu = h * c / lambda

Where h is Planck's constant (6.626 x 10^-34 J*s) and nu is radiation frequency.

Einstein's Photoelectric Equation:
K_max = h * nu - Phi = e * V_s

Where:
- K_max is the maximum kinetic energy of emitted photoelectrons.
- Phi is the metal work function (minimum energy required to liberate an electron from the surface).
- V_s is the stopping potential (voltage necessary to halt the most energetic photoelectrons).
- If nu < nu_0 (threshold frequency = Phi / h), zero photoemission occurs, regardless of light intensity.
- Light intensity governs the rate (current) of emitted photoelectrons, while frequency dictates individual kinetic energy.
""",
        """CHAPTER 7: SCHRÖDINGER EQUATION AND POTENTIAL WELLS

De Broglie postulated that matter exhibits wave properties:
lambda_deBroglie = h / p = h / (m * v)

One-Dimensional Time-Independent Schrödinger Equation:
(-hbar^2 / 2m) * (d^2 psi / dx^2) + V(x) * psi(x) = E * psi(x)

Particle in an Infinite 1D Potential Box (0 <= x <= L):
Boundary conditions: psi(0) = 0 and psi(L) = 0.
Normalized wavefunctions:
psi_n(x) = sqrt(2 / L) * sin(n * pi * x / L)

Quantized Energy Eigenvalues:
E_n = (n^2 * h^2) / (8 * m * L^2) for quantum numbers n = 1, 2, 3, ...
Key Observations:
- Zero-point energy (n = 1): E_1 > 0. The particle can never have zero kinetic energy due to Heisenberg's Uncertainty Principle: Delta x * Delta p >= hbar / 2.
- The probability density |psi_n(x)|^2 shows localized probability nodes and antinodes.
"""
    ]
    create_sample_pdf(quantum_notes_pdf, quantum_pages)

    # Sample E: Past Exam Papers
    past_papers_pdf = os.path.join(STORAGE_UPLOADS, "Past_Exam_Papers_2023_2024.pdf")
    past_pages = [
        """FINAL BOARD EXAMINATION QUESTIONS - PHYSICS (2023 & 2024 PAPERS)

Question 1 [Thermodynamics, 5 Marks]:
An ideal monatomic gas expands adiabatically from volume V1 to V2. Show that work done is given by W = (P1*V1 - P2*V2)/(gamma - 1). Explain why the temperature drops during adiabatic expansion using the First Law.

Question 2 [Thermodynamics, 6 Marks]:
A Carnot engine operates between reservoirs at 600 K and 300 K. Calculate its maximum thermal efficiency. If the engine absorbs 1200 J of heat from the hot reservoir per cycle, determine the heat rejected to the cold reservoir and the net work output.

Question 3 [Thermodynamics, 4 Marks]:
State the Clausius and Kelvin-Planck statements of the Second Law of Thermodynamics. Prove why an isolated system's entropy cannot decrease during irreversible heat conduction.

Question 4 [Electromagnetism, 5 Marks]:
Write all four Maxwell equations in differential form. State why Ampere's circulating law was incomplete for charging capacitors and derive the formula for Maxwell's displacement current.

Question 5 [Electromagnetism, 6 Marks]:
Derive the wave equation for an electromagnetic wave propagating in free space. Prove that the propagation velocity equals c = 1/sqrt(mu_0 * epsilon_0).

Question 6 [Quantum Physics, 4 Marks]:
Monochromatic light with wavelength 320 nm strikes a cesium metal cathode (work function Phi = 2.14 eV). Calculate the threshold frequency and the stopping potential required to reduce photocurrent to zero.

Question 7 [Quantum Physics, 6 Marks]:
Write the time-independent Schrödinger equation for a particle confined to an infinite potential well of width L. Find the normalized wave functions and derive the energy eigenvalue expression for state n.
"""
    ]
    create_sample_pdf(past_papers_pdf, past_pages)

    # 3. Index Documents in ChromaDB & DB Records
    reset_user_collection(user.id)
    doc_entries = [
        ("Physics_Syllabus_2026.pdf", syllabus_pdf, "syllabus"),
        ("Thermodynamics_Lecture_Notes.pdf", thermo_notes_pdf, "notes"),
        ("Electromagnetism_Core_Notes.pdf", em_notes_pdf, "notes"),
        ("Quantum_Mechanics_Notes.pdf", quantum_notes_pdf, "notes"),
        ("Past_Exam_Papers_2023_2024.pdf", past_papers_pdf, "past_paper")
    ]

    for fname, fpath, dtype in doc_entries:
        ingest_res = process_and_index_document(
            file_path=fpath,
            filename=fname,
            doc_type=dtype,
            user_id=user.id
        )
        db_doc = Document(
            user_id=user.id,
            filename=fname,
            file_path=fpath,
            doc_type=dtype,
            total_pages=ingest_res["total_pages"],
            chunk_count=ingest_res["chunk_count"],
            uploaded_at=utc_now() - timedelta(days=6)
        )
        db.add(db_doc)
    db.commit()
    print("[Seed] Ingested and indexed 5 sample documents into ChromaDB.")

    # 4. Create Syllabus Topics with Grounded Weightages
    topics_seed = [
        {
            "name": "Laws of Thermodynamics & Work",
            "category": "Thermodynamics",
            "subtopics": ["First Law dQ = dU + dW", "Adiabatic Work Expansion", "Isothermal & Isochoric Processes"],
            "description": "Conservation of energy, internal energy changes, and boundary work calculations across gas cycles.",
            "past_paper_frequency": 6,
            "exam_weightage": 3.4
        },
        {
            "name": "Entropy & Carnot Engine Cycles",
            "category": "Thermodynamics",
            "subtopics": ["Carnot Efficiency Formula", "Kelvin-Planck & Clausius Statements", "T-S Diagrams & Reversibility"],
            "description": "Second law constraints, thermal efficiency limits, and microscopic/macroscopic entropy generation.",
            "past_paper_frequency": 5,
            "exam_weightage": 3.1
        },
        {
            "name": "Maxwell's Equations & Displacement Current",
            "category": "Electromagnetism",
            "subtopics": ["Ampere-Maxwell Law", "Displacement Current J_d", "Faraday Induction & Lenz's Law"],
            "description": "Synthesis of electricity and magnetism, capacitor charge time-variation, and differential formulations.",
            "past_paper_frequency": 5,
            "exam_weightage": 3.0
        },
        {
            "name": "Electromagnetic Wave Propagation",
            "category": "Electromagnetism",
            "subtopics": ["Wave Equation Derivation", "Speed of Light Constant c", "Poynting Vector & Energy Flux"],
            "description": "Transverse wave dynamics, phase relationships between E and B, and vacuum transmission speed.",
            "past_paper_frequency": 3,
            "exam_weightage": 2.2
        },
        {
            "name": "Photoelectric Effect & Work Function",
            "category": "Quantum Mechanics",
            "subtopics": ["Einstein Photoelectric Equation", "Work Function & Threshold Frequency", "Stopping Potential V_s"],
            "description": "Photon energy quantization, electron emission energy limits, and experimental verification.",
            "past_paper_frequency": 4,
            "exam_weightage": 2.6
        },
        {
            "name": "Schrödinger Equation & Potential Wells",
            "category": "Quantum Mechanics",
            "subtopics": ["1D Time-Independent Schrödinger Eq", "Particle in a Box (Infinite Well)", "Energy Eigenvalues E_n"],
            "description": "Quantum wavefunctions, boundary condition quantization, and zero-point ground state energy.",
            "past_paper_frequency": 4,
            "exam_weightage": 2.7
        }
    ]

    db_topics = []
    for t in topics_seed:
        t_obj = Topic(
            user_id=user.id,
            name=t["name"],
            category=t["category"],
            subtopics_json=json.dumps(t["subtopics"]),
            description=t["description"],
            past_paper_frequency=t["past_paper_frequency"],
            exam_weightage=t["exam_weightage"],
            created_at=utc_now() - timedelta(days=5)
        )
        db.add(t_obj)
        db_topics.append(t_obj)
    db.commit()
    for t_obj in db_topics:
        db.refresh(t_obj)
    print(f"[Seed] Created {len(db_topics)} syllabus topics.")

    # 5. Pre-seed Historical Quiz Attempts (Demonstrating Weak, Medium, Strong + Attempt-over-Attempt Improvement!)
    # Topic 1: Laws of Thermodynamics (Attempt 1: 25% Weak, Attempt 2: 50% Medium)
    t1 = db_topics[0]
    t1_att1 = QuizAttempt(
        user_id=user.id,
        topic_id=t1.id,
        attempt_number=1,
        score_percentage=25.0,
        total_questions=4,
        correct_count=1,
        answers_summary_json=json.dumps([
            {
                "question": "What happens to internal energy during an adiabatic expansion according to the First Law?",
                "student_answer": "B) Internal energy increases because volume expands",
                "correct_answer": "A) Internal energy decreases because dW = -dU (dQ = 0)",
                "is_correct": False,
                "explanation": "In an adiabatic process dQ = 0, so work is done solely by consuming internal energy dU = -dW. As a result, gas temperature drops.",
                "citation": "Thermodynamics_Lecture_Notes.pdf, Page 1"
            },
            {
                "question": "For an ideal gas, why is dU = 0 in an isothermal process?",
                "student_answer": "A) Because internal energy depends strictly on temperature for an ideal gas",
                "correct_answer": "A) Because internal energy depends strictly on temperature for an ideal gas",
                "is_correct": True,
                "explanation": "Correct. By Joule's law, ideal gas internal energy is purely a function of temperature T.",
                "citation": "Thermodynamics_Lecture_Notes.pdf, Page 1"
            },
            {
                "question": "Which equation governs a reversible adiabatic process?",
                "student_answer": "C) P * V = constant",
                "correct_answer": "B) P * V^gamma = constant",
                "is_correct": False,
                "explanation": "P*V = constant is Boyle's law for isothermal processes. Adiabatic follows P*V^gamma = constant.",
                "citation": "Thermodynamics_Lecture_Notes.pdf, Page 1"
            },
            {
                "question": "In an isochoric process, how much boundary work is performed by the system?",
                "student_answer": "D) W = P * Delta V",
                "correct_answer": "A) Zero work (dW = 0) because volume does not change (dV = 0)",
                "is_correct": False,
                "explanation": "Since dV = 0, boundary work Integral(P dV) is strictly zero.",
                "citation": "Thermodynamics_Lecture_Notes.pdf, Page 1"
            }
        ]),
        diagnostic_reason="Missed 3/4 questions on Thermodynamics, specifically failing to apply the First Law to adiabatic processes and boundary work formulas (Thermodynamics_Lecture_Notes.pdf, Page 1).",
        completed_at=utc_now() - timedelta(days=3)
    )
    db.add(t1_att1)

    t1_att2 = QuizAttempt(
        user_id=user.id,
        topic_id=t1.id,
        attempt_number=2,
        score_percentage=50.0,
        total_questions=4,
        correct_count=2,
        answers_summary_json=json.dumps([
            {
                "question": "What happens to internal energy during an adiabatic expansion according to the First Law?",
                "student_answer": "A) Internal energy decreases because dW = -dU (dQ = 0)",
                "correct_answer": "A) Internal energy decreases because dW = -dU (dQ = 0)",
                "is_correct": True,
                "explanation": "Correctly applied adiabatic constraint dQ=0.",
                "citation": "Thermodynamics_Lecture_Notes.pdf, Page 1"
            },
            {
                "question": "In an isochoric process, how much boundary work is performed by the system?",
                "student_answer": "A) Zero work (dW = 0) because volume does not change (dV = 0)",
                "correct_answer": "A) Zero work (dW = 0) because volume does not change (dV = 0)",
                "is_correct": True,
                "explanation": "Correct. dV = 0 yields zero work.",
                "citation": "Thermodynamics_Lecture_Notes.pdf, Page 1"
            },
            {
                "question": "Which equation governs a reversible adiabatic process?",
                "student_answer": "C) P * V = constant",
                "correct_answer": "B) P * V^gamma = constant",
                "is_correct": False,
                "explanation": "Still confused with isothermal equation.",
                "citation": "Thermodynamics_Lecture_Notes.pdf, Page 1"
            },
            {
                "question": "What represents boundary work on a P-V diagram?",
                "student_answer": "C) Slope of the tangent",
                "correct_answer": "B) Area under the process curve Integral(P dV)",
                "is_correct": False,
                "explanation": "Boundary work is the definite area integral.",
                "citation": "Thermodynamics_Lecture_Notes.pdf, Page 1"
            }
        ]),
        diagnostic_reason="Improvement noted (+25%). Understood adiabatic energy transfer, but still confuses adiabatic P*V^gamma with isothermal P*V relations (Thermodynamics_Lecture_Notes.pdf, Page 1).",
        completed_at=utc_now() - timedelta(days=1)
    )
    db.add(t1_att2)

    # Topic 2: Entropy & Carnot Engine Cycles (Attempt 1: 33.3% Weak)
    t2 = db_topics[1]
    t2_att1 = QuizAttempt(
        user_id=user.id,
        topic_id=t2.id,
        attempt_number=1,
        score_percentage=33.3,
        total_questions=3,
        correct_count=1,
        answers_summary_json=json.dumps([
            {
                "question": "Can any heat engine achieve 100% thermal efficiency operating between two finite thermal reservoirs?",
                "student_answer": "B) Yes, if friction is completely removed",
                "correct_answer": "A) No, Kelvin-Planck statement prohibits 100% efficiency without waste heat rejection",
                "is_correct": False,
                "explanation": "The Kelvin-Planck statement of the Second Law explicitly states no heat engine can convert 100% of absorbed heat into work without rejecting waste heat to a cold reservoir.",
                "citation": "Thermodynamics_Lecture_Notes.pdf, Page 2"
            },
            {
                "question": "What does the area enclosed by a cycle on a T-S diagram represent?",
                "student_answer": "A) Net work done or net heat transfer Q_net",
                "correct_answer": "A) Net work done or net heat transfer Q_net",
                "is_correct": True,
                "explanation": "Since Q = Integral(T dS), the enclosed cyclic area equals net heat transferred and net work output.",
                "citation": "Thermodynamics_Lecture_Notes.pdf, Page 3"
            },
            {
                "question": "In a Carnot cycle between 600 K and 300 K, what is the maximum theoretical efficiency?",
                "student_answer": "C) 66.7%",
                "correct_answer": "B) 50% (eta = 1 - 300/600 = 0.50)",
                "is_correct": False,
                "explanation": "eta = 1 - (Tc / Th) = 1 - (300 / 600) = 0.50 (50%).",
                "citation": "Thermodynamics_Lecture_Notes.pdf, Page 2"
            }
        ]),
        diagnostic_reason="Missed 2/3 questions on Entropy & Carnot Cycles. Weakness identified in Kelvin-Planck Second Law limits and temperature conversion calculations (Thermodynamics_Lecture_Notes.pdf, Page 2).",
        completed_at=utc_now() - timedelta(days=2)
    )
    db.add(t2_att1)

    # Topic 3: Maxwell's Equations & Displacement Current (Attempt 1: 66.7% Medium)
    t3 = db_topics[2]
    t3_att1 = QuizAttempt(
        user_id=user.id,
        topic_id=t3.id,
        attempt_number=1,
        score_percentage=66.7,
        total_questions=3,
        correct_count=2,
        answers_summary_json=json.dumps([
            {
                "question": "Why did Maxwell introduce displacement current J_d to Ampere's circulating law?",
                "student_answer": "A) To satisfy continuity of current in time-varying circuits like charging capacitors",
                "correct_answer": "A) To satisfy continuity of current in time-varying circuits like charging capacitors",
                "is_correct": True,
                "explanation": "Maxwell added J_d = epsilon_0 * (dE / dt) to ensure charge conservation and continuity across capacitor gap boundaries.",
                "citation": "Electromagnetism_Core_Notes.pdf, Page 1"
            },
            {
                "question": "What is the physical significance of Gauss's Law for Magnetism: Div(B) = 0?",
                "student_answer": "A) Magnetic monopoles do not exist; magnetic field lines form closed loops",
                "correct_answer": "A) Magnetic monopoles do not exist; magnetic field lines form closed loops",
                "is_correct": True,
                "explanation": "Div(B) = 0 confirms that there are no isolated magnetic charges (monopoles).",
                "citation": "Electromagnetism_Core_Notes.pdf, Page 1"
            },
            {
                "question": "What induces an electric field according to Faraday's Law in differential form?",
                "student_answer": "C) Static magnetic fields",
                "correct_answer": "B) Time-varying magnetic fields Curl(E) = -dB/dt",
                "is_correct": False,
                "explanation": "Only time-varying magnetic fields (-dB/dt) induce electric fields; static fields do not.",
                "citation": "Electromagnetism_Core_Notes.pdf, Page 1"
            }
        ]),
        diagnostic_reason="Moderate understanding (66.7%). Mastered Ampere-Maxwell displacement concept, but stumbled on differential Faraday induction conditions (Electromagnetism_Core_Notes.pdf, Page 1).",
        completed_at=utc_now() - timedelta(days=2)
    )
    db.add(t3_att1)

    # Topic 5: Photoelectric Effect & Work Function (Attempt 1: 100% Strong)
    t5 = db_topics[4]
    t5_att1 = QuizAttempt(
        user_id=user.id,
        topic_id=t5.id,
        attempt_number=1,
        score_percentage=100.0,
        total_questions=3,
        correct_count=3,
        answers_summary_json=json.dumps([
            {
                "question": "According to Einstein's photoelectric theory, what happens if incident radiation frequency is below the threshold frequency nu_0?",
                "student_answer": "A) Zero photoemission occurs regardless of how intense the light is",
                "correct_answer": "A) Zero photoemission occurs regardless of how intense the light is",
                "is_correct": True,
                "explanation": "Each photon carries energy h*nu. If h*nu < work function Phi, no electron has sufficient energy to escape.",
                "citation": "Quantum_Mechanics_Notes.pdf, Page 1"
            },
            {
                "question": "What does increasing the intensity of incident light above threshold frequency affect?",
                "student_answer": "B) Increases the number of photoelectrons emitted per second (photocurrent)",
                "correct_answer": "B) Increases the number of photoelectrons emitted per second (photocurrent)",
                "is_correct": True,
                "explanation": "Intensity equals number of photons per second, thus increasing emission rate without changing max kinetic energy.",
                "citation": "Quantum_Mechanics_Notes.pdf, Page 1"
            },
            {
                "question": "How is stopping potential V_s directly related to maximum kinetic energy K_max?",
                "student_answer": "C) K_max = e * V_s",
                "correct_answer": "C) K_max = e * V_s",
                "is_correct": True,
                "explanation": "Stopping potential provides electrical retarding potential equal to max electron kinetic energy.",
                "citation": "Quantum_Mechanics_Notes.pdf, Page 1"
            }
        ]),
        diagnostic_reason="Complete mastery demonstrated (100%). Perfectly applied Einstein photoelectric equation, work function, and stopping potential principles (Quantum_Mechanics_Notes.pdf, Page 1).",
        completed_at=utc_now() - timedelta(days=1)
    )
    db.add(t5_att1)
    db.commit()
    print("[Seed] Created realistic historical quiz attempts demonstrating diagnostic progression.")

    # 6. Generate Adaptive Revision Plan
    # Compile topic gap list
    topics_with_gaps = [
        {
            "id": t1.id,
            "name": t1.name,
            "status": "Medium",  # 50% on last attempt
            "accuracy_pct": 50.0,
            "priority_score": round((1.0 - 0.50) * (1.0 + t1.past_paper_frequency * 0.25), 2),
            "subtopics": json.loads(t1.subtopics_json)
        },
        {
            "id": t2.id,
            "name": t2.name,
            "status": "Weak",  # 33.3%
            "accuracy_pct": 33.3,
            "priority_score": round((1.0 - 0.333) * (1.0 + t2.past_paper_frequency * 0.25), 2),
            "subtopics": json.loads(t2.subtopics_json)
        },
        {
            "id": t3.id,
            "name": t3.name,
            "status": "Medium",  # 66.7%
            "accuracy_pct": 66.7,
            "priority_score": round((1.0 - 0.667) * (1.0 + t3.past_paper_frequency * 0.25), 2),
            "subtopics": json.loads(t3.subtopics_json)
        },
        {
            "id": db_topics[3].id,  # EM waves (unattempted)
            "name": db_topics[3].name,
            "status": "Weak",  # Unattempted high priority
            "accuracy_pct": 0.0,
            "priority_score": round((1.0 - 0.0) * (1.0 + db_topics[3].past_paper_frequency * 0.25), 2),
            "subtopics": json.loads(db_topics[3].subtopics_json)
        },
        {
            "id": t5.id,
            "name": t5.name,
            "status": "Strong",  # 100%
            "accuracy_pct": 100.0,
            "priority_score": round((1.0 - 1.0) * (1.0 + t5.past_paper_frequency * 0.25), 2),
            "subtopics": json.loads(t5.subtopics_json)
        },
        {
            "id": db_topics[5].id,  # Schrodinger (unattempted)
            "name": db_topics[5].name,
            "status": "Weak",  # Unattempted
            "accuracy_pct": 0.0,
            "priority_score": round((1.0 - 0.0) * (1.0 + db_topics[5].past_paper_frequency * 0.25), 2),
            "subtopics": json.loads(db_topics[5].subtopics_json)
        }
    ]

    plan_data = generate_adaptive_revision_plan(
        topics_with_gaps=topics_with_gaps,
        days_remaining=user.days_to_exam,
        hours_per_day=user.daily_study_hours
    )

    rev_plan = RevisionPlan(
        user_id=user.id,
        days_remaining=user.days_to_exam,
        hours_per_day=user.daily_study_hours,
        plan_data_json=json.dumps(plan_data),
        created_at=utc_now()
    )
    db.add(rev_plan)
    db.commit()
    db.close()
    print("[Seed] Seed process completed successfully! Ready for immediate login and demo.")


if __name__ == "__main__":
    seed_all()
