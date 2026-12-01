'use strict';
// 실제 주소가 확정되면 아래 빈 값을 수정합니다.
const projectLinks = {hosigiFigma:'',hosigiPdf:'',snatureDetail:'',snatureFigma:''};
document.querySelectorAll('[data-project-link]').forEach(el=>{
 const address=projectLinks[el.dataset.projectLink];
 if(!address || !address.trim()) return;
 let url; try{url=new URL(address,document.baseURI);}catch{return;}
 if(!['http:','https:'].includes(url.protocol))return;
 const a=document.createElement('a');
 a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=el.textContent;
 el.replaceWith(a);
});