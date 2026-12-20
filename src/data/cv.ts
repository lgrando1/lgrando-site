export interface ExperienceEntry {
  role: string;
  organization: string;
  organizationUrl?: string;
  location: string;
  period: string;
  current?: boolean;
  highlights: string[];
}

export interface EducationEntry {
  degree: string;
  institution: string;
  period: string;
  highlights: string[];
}

export interface AwardEntry {
  title: string;
  awarder: string;
  date: string;
  summary: string;
}

export interface SkillGroup {
  category: string;
  items: string;
}

export const cvData = {
  experience: [
    {
      role: 'Collaborating Researcher',
      organization: 'School of Technology — University of Campinas (FT-UNICAMP)',
      organizationUrl: 'https://www.ft.unicamp.br/en',
      location: 'Limeira, SP, Brazil',
      period: 'Oct. 2026 – Present',
      current: true,
      highlights: [
        'Ongoing collaborative research in agent-based simulation, UAV swarm energy management, and discrete-event network performance modeling.',
      ],
    },
    {
      role: 'Assistant Professor — Computer Engineering',
      organization: 'UNISAL — Centro Universitário Salesiano de São Paulo (Campus Americana)',
      organizationUrl: 'https://unisal.br/',
      location: 'Americana, SP, Brazil',
      period: 'Aug. 2025 – Present',
      current: true,
      highlights: [
        'Lecturer in the Computer Engineering undergraduate program, including Human-Computer Interaction (HCI/UX) and core computing courses.',
        'Member of the Structuring Teaching Nucleus (NDE) since Aug. 2026.',
      ],
    },
    {
      role: 'Technical High School Teacher (Systems Development)',
      organization: 'SEDUC-SP — Escola Estadual Dr. Alfredo Cardoso',
      organizationUrl: 'https://www.educacao.sp.gov.br/',
      location: 'Piracicaba, SP, Brazil',
      period: 'Apr. 2025 – Present',
      current: true,
      highlights: [
        'Lecturer for second- and third-year students in the Technical High School Systems Development program.',
        'Courses taught: software development processes and agile methodologies, computer networks and cloud information security, front-end programming, career skills for systems development, and multidisciplinary projects.',
      ],
    },
    {
      role: 'Assistant Professor',
      organization: 'UNASP — Centro Universitário Adventista de São Paulo',
      organizationUrl: 'https://unasp.br/',
      location: 'Hortolândia, SP, Brazil',
      period: 'Aug. 2024 – Dec. 2025',
      highlights: [
        'Lecturer for Bachelor programs in Information Systems and Computer Engineering.',
        'Subjects taught: Operating Systems, Database Modeling and Management, Distributed Systems, Web Programming, Algorithms and Programming, and Information Cybersecurity.',
        'Supervised undergraduate capstone projects (TCC) and scientific initiation students.',
      ],
    },
    {
      role: 'Ph.D. Researcher & Teaching Intern (PED)',
      organization: 'School of Technology — University of Campinas (FT-UNICAMP)',
      organizationUrl: 'https://www.ft.unicamp.br/en/graduate',
      location: 'Limeira, SP, Brazil',
      period: 'Mar. 2021 – Feb. 2025',
      highlights: [
        'CAPES Ph.D. Scholarship holder; defended doctoral thesis in Feb. 2025 on agent-based modeling for UAV/IoT battery recharging coordination.',
        'Unicamp Teaching Internship Program (PED): TT413 — Mathematical Methods for Telecommunications (2021/2, Level C; 2023/2, Level B) and EB102 — Analytic Geometry and Linear Algebra (2022/1, Level C).',
      ],
    },
    {
      role: 'Basic Education Teacher (PEB I)',
      organization: 'Government of the State of São Paulo (SEDUC-SP)',
      organizationUrl: 'https://www.educacao.sp.gov.br/',
      location: 'Piracicaba, SP, Brazil',
      period: 'Mar. 2020 – Feb. 2021',
      highlights: [
        'Taught Mathematics, Chemistry, and Technology across Elementary, High School, and Adult Education.',
        'Supported remote teaching adoption (Google Classroom and Google Meet) during the COVID-19 pandemic.',
      ],
    },
    {
      role: 'Production Line Analyst (Plenary)',
      organization: 'Hyundai Motor Brasil',
      organizationUrl: 'https://www.hyundai.com.br/',
      location: 'Piracicaba, SP, Brazil',
      period: 'Aug. 2011 – May 2019',
      highlights: [
        'Managed assembly shop KPIs, continuous improvement projects (Lean/5S), defect reduction, and workplace safety initiatives.',
        'Analyzed operational deviations, led corrective and preventive actions, and coordinated shop-floor team training.',
      ],
    },
    {
      role: 'Production Engineer Trainee',
      organization: 'Kania Ind. e Com. de Acumuladores LTDA',
      location: 'Rafard, SP, Brazil',
      period: 'Sep. 2009 – Jun. 2011',
      highlights: [
        'Mapped and optimized automotive battery manufacturing flows, ergonomics, and preventive maintenance support.',
        'Conducted technical feasibility analyses for equipment acquisition and process standardization.',
      ],
    },
  ] satisfies ExperienceEntry[],

  education: [
    {
      degree: 'Ph.D. in Technology',
      institution: 'University of Campinas (FT-UNICAMP), Limeira, SP',
      period: '2021 – 2025',
      highlights: [
        'Thesis: Study for Optimization of Battery Consumption for Unmanned Aerial Vehicles (defended Feb. 2025).',
        'CAPES fellowship recipient with three semesters of undergraduate teaching internships (PED).',
      ],
    },
    {
      degree: 'Technologist in Systems Analysis and Development',
      institution: 'Universidade Cidade de São Paulo (UNICID)',
      period: '2022 – 2024',
      highlights: [
        'Focus on software engineering, algorithms, database management, and full-stack development.',
      ],
    },
    {
      degree: 'M.Sc. in Technology',
      institution: 'University of Campinas (FT-UNICAMP), Limeira, SP',
      period: '2017 – 2020',
      highlights: [
        'Dissertation: Drone battery recharging procedure using agent-based simulation and Nash equilibrium.',
        'Resulting paper received Best Paper Award in IoT at 11th IEEE IEMCON 2020.',
      ],
    },
    {
      degree: 'MBA in Quality Management',
      institution: 'FATEP — Faculdade de Tecnologia de Piracicaba',
      period: '2014 – 2015',
      highlights: ['Statistical quality control, process auditing, and industrial management methodologies.'],
    },
    {
      degree: 'B.Sc. in Materials Engineering',
      institution: 'São Paulo State University (UNESP), Guaratinguetá, SP',
      period: '2005 – 2009',
      highlights: [
        'FAPESP-funded undergraduate research on Java simulation of glass-ceramic sintering kinetics.',
        'Awarded 3rd Best Academic Performance in Materials Engineering (GPA 7.94/10).',
      ],
    },
  ] satisfies EducationEntry[],

  awards: [
    {
      title: 'Best Oral Presentation Award — XV Graduate Workshop',
      awarder: 'School of Technology (FT-UNICAMP)',
      date: 'Sep. 2024',
      summary: 'Awarded for the presentation on battery consumption analysis of IoT/UAV devices.',
    },
    {
      title: 'Best Paper Award — Internet of Things Category',
      awarder: '11th IEEE Annual IEMCON',
      date: 'Nov. 2020',
      summary: 'Awarded for "Drones Swarm Recharging: Modeling Using Agent-Based Simulation".',
    },
    {
      title: '3rd Best Academic Performance — Materials Engineering',
      awarder: 'UNESP — Guaratinguetá Campus',
      date: 'Dec. 2009',
      summary: 'Ranked third in graduating class academic performance (GPA 7.94/10).',
    },
  ] satisfies AwardEntry[],

  skills: [
    {
      category: 'Simulation & Modeling',
      items: 'NetLogo (Advanced), Agent-Based Modeling (ABMS), Discrete-Event Simulation, Complex Systems, Game Theory',
    },
    {
      category: 'Programming & Data',
      items: 'Python (Pandas, NumPy, SymPy, Scikit-learn, TensorFlow, Streamlit), R, SQL (MySQL, PostgreSQL), Java, Bash, Linux, Docker',
    },
    {
      category: 'AI & Workflows',
      items: 'Machine Learning, Local LLMs (Ollama, LM Studio), RAG, Prompt Engineering, LaTeX, Pandoc, Git',
    },
    {
      category: 'Languages',
      items: 'Portuguese (Native), English (Advanced), Spanish (Basic), Italian (Basic)',
    },
  ] satisfies SkillGroup[],
} as const;
