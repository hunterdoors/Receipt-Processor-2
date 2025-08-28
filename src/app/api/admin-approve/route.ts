import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { createClient } from '@supabase/supabase-js';

// Initialize QBO client (placeholder - replace with actual QBO client implementation)
const qboClient = {
  createExpense: async (receiptData: any, projectCode: string) => {
    // This is a placeholder - implement actual QBO API call
    console.log('Creating expense in QBO:', { receiptData, projectCode });
    return { Id: `qbo-${Date.now()}` };
  }
};

export async function POST(request: Request) {
  try {
    const { receiptId, projectCode } = await request.json();
    
    if (!receiptId || !projectCode) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Get receipt data
    const { data: receipt, error: receiptError } = await supabaseAdmin
      .from('receipts')
      .select('*')
      .eq('id', receiptId)
      .single();
    
    if (receiptError || !receipt) {
      return NextResponse.json(
        { error: 'Receipt not found' },
        { status: 404 }
      );
    }

    // Get project data
    const { data: project, error: projectError } = await supabaseAdmin
      .from('projects')
      .select('*')
      .eq('code', projectCode)
      .single();
    
    if (projectError || !project) {
      // Update receipt status to unmatched if project not found
      await supabaseAdmin
        .from('receipts')
        .update({ status: 'unmatched' })
        .eq('id', receiptId);
      
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    // Create expense in QBO
    const qboExpense = await qboClient.createExpense(receipt, projectCode);
    
    if (!qboExpense.Id) {
      return NextResponse.json(
        { error: 'Failed to create expense in QBO' },
        { status: 500 }
      );
    }

    // Create expense entry in database
    const { error: expenseError } = await supabaseAdmin
      .from('expense_entries')
      .insert([{
        receipt_id: receiptId,
        qbo_id: qboExpense.Id,
      }]);
    
    if (expenseError) {
      console.error('Error creating expense entry:', expenseError);
      return NextResponse.json(
        { error: 'Failed to create expense entry' },
        { status: 500 }
      );
    }

    // Update receipt status to approved
    await supabaseAdmin
      .from('receipts')
      .update({ 
        status: 'approved',
        project_id: project.id
      })
      .eq('id', receiptId);

    // Log the approval
    await supabaseAdmin
      .from('audit_logs')
      .insert([{
        user_id: 'system', // Replace with actual user ID from auth
        action: 'receipt_approved',
        reference_id: receiptId
      }]);

    return NextResponse.json({ success: true });
    
  } catch (error) {
    console.error('Error approving receipt:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
