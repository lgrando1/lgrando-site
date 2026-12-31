export interface ProfileLink {
  label: string;
  handle: string;
  url: string;
  external?: boolean;
}

export const site = {
  name: 'Leonardo Grando',
  displayTitle: 'Leonardo Grando, Ph.D.',
  mastheadTagline: 'Computer Engineering, Complex Systems, and Agent-Based Simulation',
  editionNote: 'Piracicaba, SP, Brazil',
  url: 'https://lgrando.com.br',
  email: 'leo@lgrando.com.br',
  location: 'Piracicaba, SP, Brazil',
  avatar: '/images/avatar.jpg',
  defaultDescription:
    'Academic folio of Dr. Leonardo Grando — Computer Engineering professor and researcher in Complex Systems, Agent-Based Simulation (NetLogo), UAV swarms, and Artificial Intelligence.',
  currentRoles: [
    {
      title: 'Professor, Computer Engineering',
      institution: 'UNISAL — Centro Universitário Salesiano de São Paulo',
      detail: 'Campus Americana — IC Advisor since Feb. 2026, NDE member since Aug. 2026',
    },
    {
      title: 'Technical High School Teacher (Systems Development)',
      institution: 'SEDUC-SP — E.E. Dr. Alfredo Cardoso',
      detail: 'Piracicaba, SP',
    },
    {
      title: 'Collaborating Researcher',
      institution: 'School of Technology (FT-UNICAMP)',
      detail: 'Oct. 2026 – Sep. 2029',
    },
  ],
  bioParagraphs: [
    'I am a professor and researcher working at the intersection of Complex Systems, Agent-Based Modeling and Simulation (ABMS), Unmanned Aerial Vehicle (UAV) swarms, and Artificial Intelligence.',
    'I hold a Ph.D. in Technology (2025) and an M.Sc. in Technology (2020) from the School of Technology at the University of Campinas (FT-UNICAMP). Before moving into academia in 2019, I spent a decade as an engineer and production analyst in the automotive industry.',
    'My research focuses on coordination strategies, battery recharging optimization, and performance evaluation for IoT and UAV swarms using NetLogo, Python, and machine learning.',
  ],
  researchInterests: [
    'Agent-Based Modeling & Simulation (NetLogo)',
    'Complex Systems & Optimization',
    'UAV Swarms & Internet of Things (IoT)',
    'Artificial Intelligence, LLMs & Data Mining',
    'Computer Engineering & Technical Education',
  ],
  resumes: {
    updatedLabel: 'Updated May 2025',
    en: '/uploads/resumeEN.pdf',
    pt: '/uploads/resumePT.pdf',
  },
  nav: [
    { label: 'Home', href: '/' },
    { label: 'Publications', href: '/publications/' },
    { label: 'Talks', href: '/event/' },
    { label: 'Notes', href: '/post/' },
    { label: 'Projects', href: '/projects/' },
    { label: 'Roadmaps', href: '/roadmaps/' },
    { label: 'CV', href: '/cv/' },
  ],
  links: [
    {
      label: 'Email',
      handle: 'leo@lgrando.com.br',
      url: 'mailto:leo@lgrando.com.br',
      external: false,
    },
    {
      label: 'Lattes CV',
      handle: '1278197446520776',
      url: 'http://lattes.cnpq.br/1278197446520776',
      external: true,
    },
    {
      label: 'ORCID',
      handle: '0000-0002-0448-209X',
      url: 'https://orcid.org/0000-0002-0448-209X',
      external: true,
    },
    {
      label: 'Google Scholar',
      handle: 'Citations profile',
      url: 'https://scholar.google.com/citations?user=cXC9OsoAAAAJ',
      external: true,
    },
    {
      label: 'ResearchGate',
      handle: 'Leonardo-Grando',
      url: 'https://www.researchgate.net/profile/Leonardo-Grando',
      external: true,
    },
    {
      label: 'LinkedIn',
      handle: 'in/lgrando123',
      url: 'https://www.linkedin.com/in/lgrando123',
      external: true,
    },
    {
      label: 'GitHub',
      handle: 'lgrando1',
      url: 'https://github.com/lgrando1',
      external: true,
    },
    {
      label: 'YouTube',
      handle: '@lgrando1',
      url: 'https://www.youtube.com/@lgrando1',
      external: true,
    },
    {
      label: 'Telegram',
      handle: 't.me/s/simulacao',
      url: 'https://t.me/s/simulacao',
      external: true,
    },
    {
      label: 'Instagram',
      handle: '@lgrando.com.br',
      url: 'https://www.instagram.com/lgrando.com.br/',
      external: true,
    },
  ] satisfies ProfileLink[],
} as const;
