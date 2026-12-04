export type RoleSlug =
  | 'admin'
  | 'gerente'
  | 'comprador'
  | 'estoquista'
  | 'vendedor'
  | 'marketing';

export type CopyCondition =
  | 'novo_lacrado'
  | 'otimo'
  | 'bom'
  | 'regular'
  | 'avariado';

export type CopyOrigin =
  | 'compra'
  | 'consignacao'
  | 'doacao'
  | 'troca'
  | 'acervo_inicial';

export type CopyStatus =
  | 'em_avaliacao'
  | 'disponivel'
  | 'reservado'
  | 'vendido'
  | 'devolvido'
  | 'extraviado'
  | 'descartado';

export type AcquisitionStatus =
  | 'rascunho'
  | 'em_avaliacao'
  | 'proposta_enviada'
  | 'aprovada'
  | 'concluida'
  | 'cancelada';

export type MovementType =
  | 'entrada_aquisicao'
  | 'transferencia_local'
  | 'reserva'
  | 'liberacao_reserva'
  | 'saida_venda'
  | 'retorno_devolucao'
  | 'ajuste_inventario'
  | 'baixa_perda';

export type ReservationStatus = 'ativa' | 'convertida' | 'expirada' | 'cancelada';

export type SaleStatus =
  | 'aberta'
  | 'concluida'
  | 'cancelada'
  | 'devolvida_parcial'
  | 'devolvida_total';

export type PaymentMethod =
  | 'dinheiro'
  | 'pix'
  | 'cartao_debito'
  | 'cartao_credito'
  | 'vale_troca'
  | 'transferencia';

export interface BookRecord {
  id: string;
  isbn_10: string | null;
  isbn_13: string | null;
  title: string;
  subtitle: string | null;
  authors: string[];
  publisher: string | null;
  publication_year: number | null;
  edition: string | null;
  language: string;
  pages: number | null;
  category_id: string | null;
}

export interface BookCopyRecord {
  id: string;
  book_id: string;
  internal_code: string;
  condition_grade: CopyCondition;
  condition_notes: string | null;
  origin_type: CopyOrigin;
  acquisition_cost_cents: number;
  sale_price_cents: number;
  minimum_price_cents: number | null;
  location_id: string | null;
  status: CopyStatus;
  is_listed_online: boolean;
  created_at: string;
  updated_at: string;
}

export interface InventoryMovementRecord {
  id: string;
  book_copy_id: string;
  movement_type: MovementType;
  previous_status: CopyStatus | null;
  new_status: CopyStatus;
  from_location_id: string | null;
  to_location_id: string | null;
  reference_type: string | null;
  reference_id: string | null;
  actor_id: string | null;
  reason: string;
  created_at: string;
}
