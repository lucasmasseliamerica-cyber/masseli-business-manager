import React from "react";
import ReactDOM from "react-dom/client";
import { SalesView } from "../../App.jsx";
import { LanguageProvider } from "../../i18n.jsx";
import "../../index.css";
window.__releaseWrites=0;
const denyWrite=()=>{window.__releaseWrites++;throw Error("SYNTHETIC_RELEASE_WRITES_FORBIDDEN");};
const settings={currency:"USD",taxEnabled:false,taxRate:0,allowNegativeInventory:false,paymentMethods:["Other","Cash","Credit Card"],channels:["In Store","Delivery"]};
const products=[
 {id:"release-coffee",name:"Release fixture coffee",sku:"R31-COFFEE",category:"Drinks",active:true,price:6.75,recipe:[],image:"https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=440&h=330&q=80"},
 {id:"release-bread",name:"Release fixture bread",sku:"R31-BREAD",category:"Bakery",active:true,price:8.25,recipe:[],image:""},
 {id:"release-inactive",name:"Inactive fixture product",sku:"R31-HIDDEN",category:"Other",active:false,price:99,recipe:[]},
];
const sale={id:"release-historical-sale",orderNo:3801,date:new Date().toISOString(),channel:"In Store",locationId:"release-location",location:"Fixture shop",employeeId:"",customerId:"",items:[{productId:"release-coffee",name:"Release fixture coffee",qty:1,unitPrice:6.75}],subtotal:6.75,discount:0,tax:0,total:6.75,paymentMethod:"Other",status:"completed",fulfillmentStatus:"Completed"};
const props={sales:[sale],persistSales:denyWrite,products,inventory:[],setInventory:denyWrite,cashTx:[],persistCash:denyWrite,settings,
 locations:[{id:"release-location",name:"Fixture shop",active:true},{id:"release-location-2",name:"Second fixture shop",active:true},{id:"release-location-inactive",name:"Inactive fixture shop",active:false}],
 employees:[{id:"release-employee",name:"Fixture staff"}],customers:[{id:"release-customer",name:"Fixture customer",active:true},{id:"release-customer-inactive",name:"Inactive fixture customer",active:false}],
 setCustomers:denyWrite,invTx:[],setInvTx:denyWrite,cashRegisters:[],loyaltyTransactions:[],setLoyaltyTransactions:denyWrite,loyaltyRewards:[],businessAlerts:[],setBusinessAlerts:denyWrite,
 currentUser:{id:"release-owner",name:"Fixture owner",role:"owner"},can:()=>true,auditLog:[],setAuditLog:denyWrite,showToast:()=>{},supabaseSalesOps:{remote:false},reloadInventory:()=>{},reloadLoyalty:()=>{},reportLoadError:()=>{}};
localStorage.setItem("nexalvo.ui.language.v1","en");
ReactDOM.createRoot(document.getElementById("root")).render(<LanguageProvider><SalesView {...props} dark={true}/></LanguageProvider>);
