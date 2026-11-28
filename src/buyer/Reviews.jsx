import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { products, shippingPerShop } from '../catalog';
import { eligibleProducts, requireBuyer } from './model';
import { useStore } from './Store';
import { AccountFrame, Notice } from './UI';

function addSample(buyer) {
  if (buyer.orders.some(order => order.id === 'GX-DEMO-DELIVERED')) return;
  const item = products[1];
  buyer.orders.push({ id:'GX-DEMO-DELIVERED', created:Date.now(), payment:'Paid', subtotal:item.price, shipping:shippingPerShop,
    total:item.price + shippingPerShop, address:{name:'Demo recipient',street:'10 Sample Street',city:'Karachi'}, attempts:[],
    shipments:[{shop:item.shop,lines:[{item,quantity:1}],shipping:shippingPerShop,status:'Delivered',tracking:'DEMO-1001'}] });
}
export default function Reviews() {
  const {buyer,update} = useStore();
  const [editing,edit] = useState('');
  const [notice,setNotice] = useState('');
  const items = eligibleProducts(buyer);
  function save(event,item) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = String(form.get('body')).trim();
    const rating = Number(form.get('rating'));
    if (!body || !Number.isInteger(rating) || rating<1 || rating>5) {setNotice('Choose a rating and write a review.');return;}
    update(draft=>{
      const account = requireBuyer(draft);
      if (!eligibleProducts(account).some(p=>p.id===item.id)) return;
      account.reviews = account.reviews.filter(r=>r.product!==item.id);
      account.reviews.push({product:item.id,rating,body});
    });
    edit(''); setNotice('Review saved.');
  }
  return <AccountFrame title="My reviews"><Notice>{notice}</Notice>{!items.length && <div className="panel"><h2>No delivered purchases yet</h2>
    <p>Reviews open when a shop delivers your item. To try reviews now, add a sample delivered order to this demo account.</p>
    <button onClick={()=>update(d=>addSample(requireBuyer(d)))}>Add sample delivered order</button></div>}
    <div className="panel-stack">{items.map(item=>{
      const review = buyer.reviews.find(row=>row.product===item.id);
      return <article className="panel" key={item.id}><h2><Link to={'/products/'+item.id}>{item.name}</Link></h2>
        {editing===item.id ? <form className="buyer-form" onSubmit={e=>save(e,item)}><label>Rating<select name="rating" defaultValue={review?.rating || 5}>
          {[5,4,3,2,1].map(n=><option key={n} value={n}>{n} / 5</option>)}</select></label>
          <label>Your review<textarea name="body" required maxLength={1000} rows={4} defaultValue={review?.body}/></label>
          <div className="buyer-links"><button className="button">Save review</button><button type="button" onClick={()=>edit('')}>Cancel</button></div></form>
        : <>{review && <><strong>{review.rating} / 5</strong><p>{review.body}</p></>}
          <div className="buyer-links"><button onClick={()=>edit(item.id)}>{review ? 'Edit review' : 'Write a review'}</button>
          {review && <button onClick={()=>{update(d=>{const a=requireBuyer(d);a.reviews=a.reviews.filter(r=>r.product!==item.id);});setNotice('Review deleted.');}}>Delete review</button>}</div></>}</article>;
    })}</div></AccountFrame>;
}
