import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// For server-side operations that require elevated privileges
export const supabaseAdmin = createClient(
  supabaseUrl,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export type Database = {
  public: {
    Tables: {
      projects: {
        Row: {
          id: string
          name: string
          code: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          code: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          code?: string
          updated_at?: string
        }
      }
      receipts: {
        Row: {
          id: string
          employee_contact: string
          file_path: string
          extracted_data: any
          status: string
          created_at: string
          project_id?: string
        }
        Insert: {
          id?: string
          employee_contact: string
          file_path: string
          extracted_data?: any
          status?: string
          created_at?: string
          project_id?: string
        }
        Update: {
          id?: string
          employee_contact?: string
          file_path?: string
          extracted_data?: any
          status?: string
          created_at?: string
          project_id?: string
        }
      }
      expense_entries: {
        Row: {
          id: string
          receipt_id: string
          qbo_id: string
          posted_at: string
        }
        Insert: {
          id?: string
          receipt_id: string
          qbo_id: string
          posted_at?: string
        }
        Update: {
          id?: string
          receipt_id?: string
          qbo_id?: string
          posted_at?: string
        }
      }
      audit_logs: {
        Row: {
          id: string
          user: string
          action: string
          reference_id: string
          timestamp: string
        }
        Insert: {
          id?: string
          user: string
          action: string
          reference_id: string
          timestamp?: string
        }
        Update: {
          id?: string
          user?: string
          action?: string
          reference_id?: string
          timestamp?: string
        }
      }
    }
  }
}
