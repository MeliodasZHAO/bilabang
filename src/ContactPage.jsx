import React from 'react';
import {EnvelopeSimple,Copy,ArrowUpRight,WechatLogo} from '@phosphor-icons/react';

const email='695325137@qq.com';
const qrImage='/community/wechat-group-20260909.jpg';
// The supplied invitation image states "9月16日前有效". Replace both when renewed.
const qrExpiresAt=Date.parse('2026-09-16T00:00:00+08:00');

export default function ContactPage({notify}) {
  const expired=Date.now()>=qrExpiresAt;
  return <main className="contact-page">
    <div className="contact-heading"><h1>联系必拉榜</h1><p>欢迎提供地点线索、内容合作、图片授权和使用反馈。</p></div>
    <div className="contact-layout">
      <section className="contact-email" aria-labelledby="contact-email-title">
        <h2 id="contact-email-title"><EnvelopeSimple size={23}/> 邮箱</h2>
        <p className="contact-address">{email}</p>
        <div className="contact-actions"><a className="primary" href={`mailto:${email}?subject=${encodeURIComponent('必拉榜合作与交流')}`}>邮件联系 <ArrowUpRight size={18}/></a><button className="outline" onClick={async()=>{try{await navigator.clipboard.writeText(email);notify('邮箱已复制');}catch{notify('复制不可用，请手动复制邮箱地址');}}}><Copy size={17}/>复制邮箱</button></div>
      </section>
      <section className="contact-group" aria-labelledby="contact-group-title">
        <div className="contact-group-heading"><WechatLogo size={23}/><h2 id="contact-group-title">微信交流群</h2></div>
        {expired ? <a className="text-action" href={`mailto:${email}?subject=${encodeURIComponent('申请加入必拉榜交流群')}`}>邮件申请加入 <ArrowUpRight size={16}/></a> : <>
          <a className="contact-qr" href={qrImage} target="_blank" rel="noreferrer" aria-label="打开微信群二维码"><img src={qrImage} width="1031" height="1449" alt="必拉榜微信群二维码"/></a>
          <p className="contact-qr-help">用微信扫一扫，或打开原图后保存识别。</p>
        </>}
      </section>
    </div>
  </main>;
}
