/**
 * Um parâmetro do endereço como texto único. Quando ele vem repetido
 * (`?redirect=/a&redirect=/b`), o Next entrega uma lista: vale o primeiro.
 * As páginas leem os parâmetros por aqui para nunca passar adiante, como se
 * fosse texto, uma lista que quebraria quem espera `string`.
 */
export function firstSearchParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
