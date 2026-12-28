export interface Expense {
  id: string;
  user_id: string;
  expense_type: string;
  expense_date: string;
  amount: string | number;
  notes: string | null;
  created_at: string;
  created_by: string;
  updated_at: string | null;
  updated_by: string;
  attachment: {
    id: string;
    filename: string;
    filetype: string;
    filesize: number;
  } | null;
}

export interface ExpenseResponse {
  success: boolean;
  message: string;
  data: Expense[];
}