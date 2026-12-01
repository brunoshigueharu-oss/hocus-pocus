import { z } from "zod";

const companySchema = z.object({
  /** Razão social, como está no cartão CNPJ. */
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
 * e que o Wix Payments confere para aprovar a conta. A editora ainda não
 * informou nenhum — cada campo entra aqui quando chegar, e o rodapé só mostra o
 * bloco quando estiver completo.
 */
export const COMPANY: Company = companySchema.parse({});

/** Todos os dados da empresa já chegaram. */
export function isCompanyComplete(company: Company): company is Required<Company> {
  return Boolean(company.legalName && company.cnpj && company.address && company.phone);
}
