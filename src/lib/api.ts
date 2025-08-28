import { supabase } from './supabase'

export interface Receipt {
  id: string
  employee_contact: string
  file_path: string
  extracted_data: any
  status: 'pending' | 'processing' | 'unmatched' | 'approved' | 'rejected'
  created_at: string
  project_id?: string
}

export interface Project {
  id: string
  name: string
  code: string
  updated_at: string
}

export interface ExpenseEntry {
  id: string
  receipt_id: string
  qbo_id: string
  posted_at: string
}

export interface AuditLog {
  id: string
  user: string
  action: string
  reference_id: string
  timestamp: string
}

// Receipt operations
export const getReceipts = async (): Promise<Receipt[]> => {
  const { data, error } = await supabase
    .from('receipts')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export const getReceiptById = async (id: string): Promise<Receipt | null> => {
  const { data, error } = await supabase
    .from('receipts')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

export const updateReceipt = async (id: string, updates: Partial<Receipt>): Promise<Receipt> => {
  const { data, error } = await supabase
    .from('receipts')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export const approveReceipt = async (id: string, projectId: string): Promise<void> => {
  const response = await fetch('/api/admin-approve', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ receiptId: id, projectId }),
  })

  if (!response.ok) {
    throw new Error('Failed to approve receipt')
  }
}

// Project operations
export const getProjects = async (): Promise<Project[]> => {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('name', { ascending: true })

  if (error) throw error
  return data || []
}

export const createProject = async (project: Omit<Project, 'id' | 'updated_at'>): Promise<Project> => {
  const { data, error } = await supabase
    .from('projects')
    .insert(project)
    .select()
    .single()

  if (error) throw error
  return data
}

// Expense entry operations
export const getExpenseEntries = async (): Promise<ExpenseEntry[]> => {
  const { data, error } = await supabase
    .from('expense_entries')
    .select('*')
    .order('posted_at', { ascending: false })

  if (error) throw error
  return data || []
}

// Audit log operations
export const getAuditLogs = async (): Promise<AuditLog[]> => {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('timestamp', { ascending: false })

  if (error) throw error
  return data || []
}

export const createAuditLog = async (log: Omit<AuditLog, 'id' | 'timestamp'>): Promise<AuditLog> => {
  const { data, error } = await supabase
    .from('audit_logs')
    .insert(log)
    .select()
    .single()

  if (error) throw error
  return data
}

// Dashboard statistics
export const getDashboardStats = async () => {
  const [receipts, projects, expenseEntries] = await Promise.all([
    getReceipts(),
    getProjects(),
    getExpenseEntries(),
  ])

  const pendingReceipts = receipts.filter(r => r.status === 'pending' || r.status === 'processing').length
  const unmatchedReceipts = receipts.filter(r => r.status === 'unmatched').length
  const approvedReceipts = receipts.filter(r => r.status === 'approved').length

  return {
    totalReceipts: receipts.length,
    pendingReceipts,
    unmatchedReceipts,
    approvedReceipts,
    totalProjects: projects.length,
    totalExpenseEntries: expenseEntries.length,
  }
}
