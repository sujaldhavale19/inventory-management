import React, { useEffect, useState } from 'react';
import api from '../api';

const InventoryHistorySidebar = ({ product, onClose }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/products/${product.id}/history`);
        setHistory(res.data.data || []);
      } catch (err) {
        console.error('Failed to load history', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [product.id]);

  return (
    <div className="sidebar-backdrop" onClick={onClose}>
      <div className="sidebar" onClick={e => e.stopPropagation()}>
        <div className="sidebar-header">
          <h2>Inventory History</h2>
          <button className="btn small" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="sidebar-subtitle">Product: {product.name}</p>

        {loading && <div className="status-message">Loading history...</div>}
        {!loading && history.length === 0 && (
          <div className="status-message">No history records.</div>
        )}

        <ul className="history-list">
          {history.map(item => (
            <li key={item.id} className="history-item">
              <div className="history-quantities">
                <span>Old: {item.old_quantity}</span>
                <span>New: {item.new_quantity}</span>
              </div>
              <div className="history-meta">
                <span>{new Date(item.change_date).toLocaleString()}</span>
                <span className="history-user">{item.user_info}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default InventoryHistorySidebar;
