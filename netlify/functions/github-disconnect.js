const {COOKIE,cookie,cookies,decrypt,csrfOk,json}=require('./_shared');
exports.handler=async(event)=>{
  if(event.httpMethod!=='POST')return json(405,{error:'Method not allowed.'});
  const s=decrypt(cookies(event)[COOKIE]);   /* decrypt only; no token refresh round-trip */
  if(s&&!csrfOk(event,s))return json(403,{error:'Invalid or expired request.'});
  return json(200,{ok:true},[cookie(COOKIE,'',0)]);
};
