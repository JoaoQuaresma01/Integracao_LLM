export type NivelTrilha = "iniciante" | "intermediario" | "avancado";

export type PerguntaGerada = {
  enunciado: string;
  alternativas: string[];
  indiceRespostaCorreta: number;
};

export type ModuloGerado = {
  titulo: string;
  descricao: string;
  perguntas: PerguntaGerada[];
};

export type GerarTrilhaRequest = {
  titulo?: string;
  tema: string;
  nivel?: NivelTrilha;
  /** Texto extra vindo do Estudemy (ex.: objetivos, público). */
  contextoAdicional?: string;
  numeroModulos?: number;
  perguntasPorModulo?: number;
};

export type GerarTrilhaResponse = {
  descricaoTrilha: string;
  modulos: ModuloGerado[];
  rag: {
    chunksUsados: number;
    trechos: { texto: string; score: number }[];
  };
};
