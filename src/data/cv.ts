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

export interface SupervisionEntry {
  category: string;
  period: string;
  institution: string;
  title: string;
  role: string;
  participants: string;
  details: string[];
  links?: { label: string; url: string; external?: boolean }[];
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
      organization: 'School of Technology (FT) — University of Campinas (UNICAMP)',
      organizationUrl: 'https://www.ft.unicamp.br/en',
      location: 'Limeira, SP, Brazil',
      period: 'Oct. 1, 2026 – Sep. 30, 2029',
      current: true,
      highlights: [
        'Voluntary appointment under the Collaborating Professor and Collaborating Researcher Program (Law No. 9,608/1998 and CONSU Resolution A-16/2020; approved by the FT Congregation on Sep. 3, 2026).',
        'Supervisor: Prof. Dr. Marli de Freitas Gomes Hernandez.',
      ],
    },
    {
      role: 'Professor — Computer Engineering',
      organization: 'Centro Universitário Salesiano de São Paulo (UNISAL)',
      organizationUrl: 'https://unisal.br/',
      location: 'Americana, SP, Brazil',
      period: 'Aug. 2025 – Present',
      current: true,
      highlights: [
        'Computer Engineering undergraduate program (19 h/week, CLT).',
        'Member of the Structuring Teaching Nucleus (NDE) since Aug. 2026.',
        'Undergraduate Research (IC) Advisor since Feb. 2026.',
      ],
    },
    {
      role: 'Middle/High School Teacher (Technical Systems Development)',
      organization: 'Government of the State of São Paulo (SEDUC-SP) — E.E. Dr. Alfredo Cardoso',
      organizationUrl: 'https://www.educacao.sp.gov.br/',
      location: 'Piracicaba, SP, Brazil',
      period: 'Apr. 2025 – Present',
      current: true,
      highlights: [
        'Technical High School program in Systems Development (20 h/week, Public Servant).',
      ],
    },
    {
      role: 'Higher Education Professor',
      organization: 'Centro Universitário Adventista de São Paulo (UNASP)',
      organizationUrl: 'https://unasp.br/',
      location: 'Hortolândia, SP, Brazil',
      period: 'Aug. 2024 – Dec. 2025',
      highlights: [
        'Assistant Professor N1G4 (2024–2025, 13 h/week) and Lecturer N3G1 (2025, 26 h/week).',
        'Taught across Computer Engineering, Information Systems, and the Technical IT program.',
      ],
    },
    {
      role: 'Teaching Internship Program (PED — Partial Teaching Support)',
      organization: 'School of Technology (FT) — University of Campinas (UNICAMP)',
      organizationUrl: 'https://www.ft.unicamp.br/en/graduate',
      location: 'Limeira, SP, Brazil',
      period: '2021 – 2023',
      highlights: [
        'Graduate teaching internship (8 h/week):',
        '2023: PED Level B — TT413A (Mathematical Methods for Telecommunications).',
        '2022: PED Level C — EB102C (Analytic Geometry and Linear Algebra).',
        '2021: PED Level C — TT413A (Mathematical Methods for Telecommunications).',
      ],
    },
    {
      role: 'Basic Education Teacher (PEB I)',
      organization: 'Government of the State of São Paulo (SEDUC-SP)',
      organizationUrl: 'https://www.educacao.sp.gov.br/',
      location: 'Piracicaba, SP, Brazil',
      period: 'Mar. 2020 – Feb. 2021',
      highlights: [
        'Temporary Public Servant under LC 1093/2009 (20 h/week).',
        'Taught High School Chemistry, Middle School Mathematics, Projeto Inova (Technology and Innovation), Computational Thinking electives, and Adult Education (EJA) Mathematics and Chemistry.',
      ],
    },
    {
      role: 'Plenary Production Line Analyst',
      organization: 'Hyundai Motor Brasil Montadora de Automóveis LTDA (HMB)',
      organizationUrl: 'https://www.hyundai.com.br/',
      location: 'Piracicaba, SP, Brazil',
      period: 'Aug. 2011 – May 2019',
      highlights: [
        'Assembly Department (44 h/week, CLT).',
        'Managed assembly shop KPIs, continuous improvement projects (Lean/5S), defect reduction, and workplace safety initiatives.',
        'Analyzed operational deviations, led corrective and preventive actions, and coordinated shop-floor team training.',
      ],
    },
    {
      role: 'Production Engineer Trainee',
      organization: 'Kania Ind. e Com. de Acumuladores Automotivos (KANIA)',
      location: 'Rafard, SP, Brazil',
      period: 'Sep. 2009 – Jun. 2011',
      highlights: [
        'Manufacturing engineering (44 h/week, CLT).',
        'Planned work routine standardization, preventive maintenance, and productivity metrics, alongside technical quotations supported by case studies.',
        'Participated in the Continuous Improvement program applying 5S and quick tool changeover, and developed work routines and employee training.',
      ],
    },
    {
      role: 'Undergraduate Research Fellow (FAPESP Scientific Initiation)',
      organization: 'São Paulo State University (UNESP)',
      location: 'Guaratinguetá, SP, Brazil',
      period: '2009',
      highlights: [
        'FAPESP Scholarship (Grant 09/06867-0).',
        'Project: "Desenvolvimento de um software em JAVA para cálculo da cinética de sinterização de vidros" (Advisor: Prof. Dr. Eduardo Bellini Ferreira).',
      ],
    },
  ] satisfies ExperienceEntry[],

  supervisions: [
    {
      category: 'Undergraduate Research (IC) — BIC/BIT-SAL',
      period: 'Feb. 2026 – 2026',
      institution: 'UNISAL — Americana Unit, Campus Maria Auxiliadora',
      title:
        'Modelagem de um framework para avaliação de cenários de entrega de medicamentos a pessoas idosas via drones autônomos utilizando simulação baseada em agentes',
      role: 'Advisor (Full-year 2026 cycle — 1st and 2nd semesters)',
      participants:
        'Fellows: Aruã Rorato Penteado (Computer Engineering), Júlia Bernaque Sardinha (Computer Engineering), Júlia de Godoy Gomes (Psychology), and Juliana Assis de Souza (Psychology).',
      details: [
        'NetLogo simulation development, experimental execution, and dissemination of results at the 26th CONIC-SEMESP and Mostra Acadêmica do UNISAL.',
      ],
    },
    {
      category: 'Academic Event Proceedings — 26th CONIC-SEMESP',
      period: 'Nov. 12, 2026',
      institution: 'Anais do Conic-Semesp, v. 14, São Paulo: SEMESP, 2026 (ISSN: 2357-8904)',
      title:
        'Perfis Biopsicossociais para a Construção de Agentes Idosos em um Sistema de Distribuição de Medicamentos por Drones',
      role: 'Advisor — Category: Ongoing (Em andamento), Human and Applied Social Sciences / Psychology',
      participants:
        'Authors: Juliana Assis de Souza, Júlia Bernaque Sardinha, Aruã Rorato Penteado, Júlia de Godoy Gomes, and Leonardo Grando (Advisor).',
      details: [],
      links: [
        {
          label: 'Official Proceedings PDF',
          url: 'https://www.conic-semesp.org.br/anais/files/2026/trabalho-1000016499.pdf?1797852134',
          external: true,
        },
        {
          label: 'Publication Page',
          url: '/publications/souza-2026-conic-semesp/',
          external: false,
        },
      ],
    },
    {
      category: 'Full Paper in Proceedings & B.Sc. Capstone (TCC) — V ENAIC',
      period: 'Event: Nov. 30, 2025 · Published: 2026',
      institution:
        'Anais do ENAIC — Encontro Nacional de Inovação e Ciência da Educação Adventista (ISBN: 9786527228042)',
      title:
        'Automação Financeira e Comercial para Pequenos Negócios: Um Sistema Integrado de Vendas e Gestão Financeira',
      role: 'Advisor — Completed B.Sc. Capstone (TCC) at UNASP (2025)',
      participants:
        'Authors: Matheus Henrique Santos Pereira (Information Systems, UNASP), Kelly Cristina de Oliveira (Computer Engineering, UNASP), and Leonardo Grando (Advisor, UNASP).',
      details: [
        'Full paper resulting from undergraduate capstone (TCC) supervision completed in 2025 at Centro Universitário Adventista de São Paulo (UNASP) and presented online at V ENAIC (Nov. 30, 2025).',
      ],
      links: [
        {
          label: 'Official Proceedings',
          url: 'https://eventos.unasp.edu.br/anais/venaiceducacaoadventista/1363844-automacao-financeira-e-comercial-para-pequenos-negocios--um-sistema-integrado-de-vendas-e-gestao-financeira/',
          external: true,
        },
        {
          label: 'Publication Page',
          url: '/publications/pereira-2026-enaic/',
          external: false,
        },
      ],
    },
  ] satisfies SupervisionEntry[],

  education: [
    {
      degree: 'Specialization in University Teaching (Especialização Lato Sensu em Docência Universitária)',
      institution: 'Centro Universitário Adventista de São Paulo (UNASP), Brazil — Distance Learning (EAD)',
      period: 'Feb. 2025 – Nov. 2025',
      highlights: [
        'Workload: 360 hours (coursework completed Nov. 18, 2025; certificate issued Dec. 17, 2025).',
      ],
    },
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
        'FAPESP-funded undergraduate research (Grant 09/06867-0) on Java simulation of glass-ceramic sintering kinetics.',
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
