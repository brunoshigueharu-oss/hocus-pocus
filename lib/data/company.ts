import { z } from "zod";

const companySchema = z.object({
  /** Razão social, como está no cartão CNPJ. De MEI, só o nome do titular: a
   * Receita junta o CPF ao nome, e o CPF não vai para o site. */
  legalName: z.string().min(1).optional(),
  cnpj: z
    .string()
    .regex(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/, "CNPJ no formato 00.000.000/0000-00.")
    .optional(),
  /** Endereço comercial numa linha só, com cidade, UF e CEP. */
  address: z.string().min(1).optional(),
  phone: z.string().min(1).optional(),
});

export type Company = z.infer<typeof companySchema>;

/**
 * Quem vende: os dados que uma loja online precisa mostrar (Decreto 7.962/2013)
 * e que o Wix Payments confere para aprovar a conta. A editora é um MEI; CNPJ,
 * endereço e telefone vieram dela, e o nome e o CEP, do cadastro público do
 * CNPJ. O rodapé só mostra o bloco quando todos os campos estão aqui.
 */
export const COMPANY: Company = companySchema.parse({
  legalName: "Gustavo Ravaglio",
  cnpj: "22.942.568/0001-64",
  address: "Rua Dr. Goulin, 1497, Hugo Lange, Curitiba - PR, CEP 80040-280",
  phone: "(41) 98853-1737",
});

/** Todos os dados da empresa já chegaram. */
export function isCompanyComplete(company: Company): company is Required<Company> {
  return Boolean(company.legalName && company.cnpj && company.address && company.phone);
}
