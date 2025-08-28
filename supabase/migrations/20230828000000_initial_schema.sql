-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Projects table
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Receipts table
CREATE TABLE IF NOT EXISTS public.receipts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_contact TEXT NOT NULL,
  file_path TEXT NOT NULL,
  extracted_data JSONB,
  status TEXT NOT NULL DEFAULT 'pending',
  project_id UUID REFERENCES public.projects(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Expense entries table
CREATE TABLE IF NOT EXISTS public.expense_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  receipt_id UUID NOT NULL REFERENCES public.receipts(id) ON DELETE CASCADE,
  qbo_id TEXT,
  amount DECIMAL(10, 2) NOT NULL,
  expense_date DATE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audit logs table
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id UUID NOT NULL,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_receipts_status ON public.receipts(status);
CREATE INDEX IF NOT EXISTS idx_receipts_employee_contact ON public.receipts(employee_contact);
CREATE INDEX IF NOT EXISTS idx_expense_entries_receipt_id ON public.expense_entries(receipt_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at);

-- Set up RLS policies
-- Projects
CREATE POLICY "Enable read access for all users" ON public.projects
  FOR SELECT USING (true);

CREATE POLICY "Enable insert for authenticated users" ON public.projects
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Receipts
CREATE POLICY "Enable read access for owners and admins" ON public.receipts
  FOR SELECT USING (
    auth.uid()::text = employee_contact OR
    auth.jwt() ->> 'role' = 'service_role'
  );

CREATE POLICY "Enable insert for authenticated users" ON public.receipts
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Expense Entries
CREATE POLICY "Enable read access for admins" ON public.expense_entries
  FOR SELECT USING (auth.jwt() ->> 'role' = 'service_role');

-- Audit Logs
CREATE POLICY "Enable read access for admins" ON public.audit_logs
  FOR SELECT USING (auth.jwt() ->> 'role' = 'service_role');

-- Create a function to update the updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_projects_updated_at
BEFORE UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_receipts_updated_at
BEFORE UPDATE ON public.receipts
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_expense_entries_updated_at
BEFORE UPDATE ON public.expense_entries
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create a function to log changes
CREATE OR REPLACE FUNCTION log_changes()
RETURNS TRIGGER AS $$
DECLARE
  user_id TEXT;
BEGIN
  user_id := auth.uid();
  
  IF (TG_OP = 'INSERT') THEN
    INSERT INTO public.audit_logs (
      user_id, action, table_name, record_id, new_values
    ) VALUES (
      user_id, 'INSERT', TG_TABLE_NAME, NEW.id, to_jsonb(NEW)
    );
    RETURN NEW;
  ELSIF (TG_OP = 'UPDATE') THEN
    INSERT INTO public.audit_logs (
      user_id, action, table_name, record_id, old_values, new_values
    ) VALUES (
      user_id, 'UPDATE', TG_TABLE_NAME, NEW.id, to_jsonb(OLD), to_jsonb(NEW)
    );
    RETURN NEW;
  ELSIF (TG_OP = 'DELETE') THEN
    INSERT INTO public.audit_logs (
      user_id, action, table_name, record_id, old_values
    ) VALUES (
      user_id, 'DELETE', TG_TABLE_NAME, OLD.id, to_jsonb(OLD)
    );
    RETURN OLD;
  END IF;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers for audit logging
CREATE TRIGGER projects_audit
AFTER INSERT OR UPDATE OR DELETE ON public.projects
FOR EACH ROW EXECUTE FUNCTION log_changes();

CREATE TRIGGER receipts_audit
AFTER INSERT OR UPDATE OR DELETE ON public.receipts
FOR EACH ROW EXECUTE FUNCTION log_changes();

CREATE TRIGGER expense_entries_audit
AFTER INSERT OR UPDATE OR DELETE ON public.expense_entries
FOR EACH ROW EXECUTE FUNCTION log_changes();

-- Create a function to handle receipt status changes
CREATE OR REPLACE FUNCTION handle_receipt_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    -- Insert into expense_entries when a receipt is approved
    INSERT INTO public.expense_entries (
      receipt_id,
      amount,
      expense_date,
      description
    ) VALUES (
      NEW.id,
      (NEW.extracted_data->>'amount')::DECIMAL(10,2),
      (NEW.extracted_data->>'date')::DATE,
      COALESCE(NEW.extracted_data->>'description', 'Receipt #' || NEW.id::TEXT)
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for receipt status changes
CREATE TRIGGER receipt_status_change
AFTER UPDATE OF status ON public.receipts
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION handle_receipt_status_change();
