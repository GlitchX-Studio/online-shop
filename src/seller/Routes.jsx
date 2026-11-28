import React from 'react';
import { Route, useLocation } from 'react-router-dom';
import { Application, ApplicationStatus, SellerLogin } from './Entry';
import { Dashboard, StorefrontEditor, Workspace } from './Workspace';
import { ProductEditor, ProductList } from './Products';
import { SellerOrderDetail, SellerOrders } from './Orders';
import './seller.css';

function EditorRoute() {
  const { pathname } = useLocation();
  return <ProductEditor key={pathname} />;
}
export function sellerRoutes() {
  return (
    <>
      <Route path="/seller/login" element={<SellerLogin />} />
      <Route path="/seller/apply" element={<Application />} />
      <Route path="/seller/status" element={<ApplicationStatus />} />
      <Route path="/seller" element={<Workspace />}>
        <Route index element={<Dashboard />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="storefront" element={<StorefrontEditor />} />
        <Route path="products" element={<ProductList />} />
        <Route path="products/new" element={<EditorRoute />} />
        <Route path="products/:id" element={<EditorRoute />} />
        <Route path="orders" element={<SellerOrders />} />
        <Route path="orders/:id" element={<SellerOrderDetail />} />
      </Route>
    </>
  );
}
