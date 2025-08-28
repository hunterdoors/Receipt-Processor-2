import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// Disable body parsing, we need the raw body to verify the webhook signature
export const config = {
  api: {
    bodyParser: false,
  },
};

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const from = formData.get('From')?.toString();
    const mediaUrls = formData.getAll('MediaUrl') as string[];
    
    if (!from || !mediaUrls.length) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Process each media URL
    for (const mediaUrl of mediaUrls) {
      // Download the media
      const mediaResponse = await fetch(mediaUrl);
      if (!mediaResponse.ok) continue;
      
      const mediaBlob = await mediaResponse.blob();
      const mediaBuffer = Buffer.from(await mediaBlob.arrayBuffer());
      
      // Generate a unique filename
      const fileExt = mediaUrl.split('.').pop()?.toLowerCase() || 'jpg';
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}.${fileExt}`;
      const filePath = `receipts/${fileName}`;
      
      // Upload to Supabase Storage
      const { error: uploadError } = await supabaseAdmin.storage
        .from('receipts')
        .upload(filePath, mediaBuffer);
      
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
          extracted_data: {}
        }]);
      
      if (dbError) {
        console.error('Error creating receipt record:', dbError);
      }
    }
    
    // Return TwiML response
    const response = new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?><Response><Message>Thank you for your submission. We\'ve received your receipt(s).</Message></Response>',
      {
        headers: {
          'Content-Type': 'text/xml',
        },
      }
    );
    
    return response;
    
  } catch (error) {
    console.error('Error processing Twilio webhook:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
