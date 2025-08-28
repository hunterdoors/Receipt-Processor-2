import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

interface AttachmentInfo {
  filename: string;
  type: string;
  [key: string]: any;
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const from = formData.get('from')?.toString() || '';
    const subject = formData.get('subject')?.toString() || '';
    const text = formData.get('text')?.toString() || '';
    const attachmentInfo = formData.get('attachment-info')?.toString() || '{}';
    const attachments: Record<string, AttachmentInfo> = JSON.parse(attachmentInfo);
    
    if (!from) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Process each attachment
    for (const [attachmentId, attachmentInfo] of Object.entries(attachments)) {
      const fileData = formData.get(attachmentId);
      if (!fileData || !(fileData instanceof Blob)) continue;
      
      const fileBuffer = Buffer.from(await fileData.arrayBuffer());
      const fileExt = attachmentInfo.filename.split('.').pop()?.toLowerCase() || 'bin';
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}.${fileExt}`;
      const filePath = `receipts/${fileName}`;
      
      // Upload to Supabase Storage
      const { error: uploadError } = await supabaseAdmin.storage
        .from('receipts')
        .upload(filePath, fileBuffer, {
          contentType: attachmentInfo.type || 'application/octet-stream',
        });
      
      if (uploadError) {
        console.error('Error uploading file:', uploadError);
        continue;
      }
      
      // Get public URL
      const { data: { publicUrl } } = supabaseAdmin.storage
        .from('receipts')
        .getPublicUrl(filePath);
      
      // Create receipt record
      const { error: dbError } = await supabaseAdmin
        .from('receipts')
        .insert([{
          employee_contact: from,
          file_path: filePath,
          status: 'pending',
          extracted_data: {
            subject,
            text,
            original_filename: attachmentInfo.filename,
          }
        }]);
      
      if (dbError) {
        console.error('Error creating receipt record:', dbError);
      }
    }
    
    return NextResponse.json({ success: true });
    
  } catch (error) {
    console.error('Error processing SendGrid webhook:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
