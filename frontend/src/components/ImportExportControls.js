import React, { useRef, useState } from 'react';
import api from '../api';

const ImportExportControls = ({ onImported }) => {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const handleExport = () => {
    window.open('/api/products/export', '_blank');
  };

  const handleImportClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = null;
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('csvFile', file);

    try {
      setUploading(true);
      const res = await api.post('/products/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      alert(
        `Import done. Added: ${res.data.added}, Skipped: ${res.data.skipped}`
      );
      onImported();
    } catch (err) {
      console.error('Import failed', err);
      alert('Import failed. Check console for details.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="import-export-container">
      <button className="btn" onClick={handleImportClick} disabled={uploading}>
        {uploading ? 'Importing...' : 'Import CSV'}
      </button>
      <button className="btn" onClick={handleExport}>
        Export CSV
      </button>
      <input
        type="file"
        accept=".csv"
        style={{ display: 'none' }}
        ref={fileInputRef}
        onChange={handleFileChange}
      />
    </div>
  );
};

export default ImportExportControls;
