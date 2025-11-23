import React from 'react';
import ProductRow from './ProductRow';

const ProductTable = ({ products, onProductUpdated, onProductDeleted, onViewHistory }) => {
  return (
    <div className="table-wrapper">
      <table className="product-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Unit</th>
            <th>Category</th>
            <th>Brand</th>
            <th>Stock</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.length === 0 && (
            <tr>
              <td colSpan="7" style={{ textAlign: 'center' }}>
                No products found.
              </td>
            </tr>
          )}
          {products.map(product => (
            <ProductRow
              key={product.id}
              product={product}
              onProductUpdated={onProductUpdated}
              onProductDeleted={onProductDeleted}
              onViewHistory={onViewHistory}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ProductTable;
