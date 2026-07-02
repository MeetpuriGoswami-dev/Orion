
CREATE POLICY "demo docs read" ON storage.objects FOR SELECT USING (bucket_id = 'documents');
CREATE POLICY "demo docs insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'documents');
CREATE POLICY "demo docs delete" ON storage.objects FOR DELETE USING (bucket_id = 'documents');
