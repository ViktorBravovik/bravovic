// Only an explicit delivery receipt or a complete PDF unlocks the flight.
module.exports = async function plan(req, res) {
  res.setHeader('Cache-Control','private, no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow','POST');
    return res.status(405).end();
  }
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''))
    return res.status(415).end();
  const {email,plan} = req.body || {};
  const selected=require('../assets/plans.json').find(item=>item.id===plan);
  if (!selected || typeof email !== 'string' || email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).end();
  const endpoint=process.env.PLANS_ENDPOINT;
  if (!endpoint) return res.status(200).json({downloadUrl:'/assets/'+encodeURIComponent(selected.title)+'.pdf'});
  try {
    const url=new URL(endpoint);
    if (url.protocol !== 'https:') throw Error();
    const form=new FormData();
    form.append('email',email);
    form.append('plan',plan);
    const reply=await fetch(url,{method:'POST',body:form,redirect:'error',
      headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000)});
    if (!reply.ok) throw Error();
    const receipt=await reply.json();
    if (receipt.delivered === true) return res.status(200).json({delivered:true});
    if (typeof receipt.downloadUrl==='string' && new URL(receipt.downloadUrl).protocol==='https:')
      return res.status(200).json({downloadUrl:receipt.downloadUrl});
    throw Error();
  } catch {
    return res.status(502).json({error:'unconfirmed'});
  }
};
