export interface Projeto {
  titulo: string;
  descricao: string;
  categoria: 'pesquisa' | 'ensino';
  tag: string;
}

export const projetos: Projeto[] = [
  {
    titulo: 'Simulação de Enxames de UAVs e Redes 5G',
    descricao: 'Modelagem baseada em agentes para logística de recarga e resiliência em cenários de desastre.',
    categoria: 'pesquisa',
    tag: 'ABMS · NetLogo',
  },
  {
    titulo: 'Otimização Espacial de Cobertura 5G',
    descricao: 'Análise geoespacial e modelos de cobertura máxima em Python.',
    categoria: 'pesquisa',
    tag: 'Python · GIS',
  },
  {
    titulo: 'Estrutura de Dados',
    descricao: 'Listas, árvores, grafos, complexidade e implementações práticas em laboratório.',
    categoria: 'ensino',
    tag: 'Graduação',
  },
  {
    titulo: 'Sistemas Operacionais',
    descricao: 'Processos, threads, escalonamento, gerência de memória e sistemas de arquivos.',
    categoria: 'ensino',
    tag: 'Graduação',
  },
];