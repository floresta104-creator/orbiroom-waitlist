/* ============================================================
   이메일 사전 신청 — Supabase waitlist 테이블에 저장한다.

   이 파일은 브라우저에서 그대로 실행된다. 빌드 단계가 없다.
   설정값은 index.html 의 window.APP_CONFIG 에서 읽는다.

   보안 전제
   - 여기서 쓰는 키는 publishable key 다. 브라우저에 노출되는 것이 정상이다.
   - 대신 테이블에 RLS 를 켜고 INSERT 만 허용해야 한다(supabase-setup.sql).
     그 설정이 없으면 남이 신청자 목록을 읽어갈 수 있다.
   - service_role key · secret key · DB 비밀번호는 이 파일에 절대 두지 않는다.
   - 브라우저에서 SELECT 하지 않는다. 신청 건수는 Supabase 대시보드에서만 본다.
   ============================================================ */
const CFG = window.APP_CONFIG || {};
const TABLE = CFG.SUPABASE_TABLE || 'waitlist';

const MSG = {
  ok:      '신청이 완료되었습니다. 소식이 준비되면 알려드릴게요.',
  dup:     '이미 신청된 이메일입니다.',
  email:   '올바른 이메일 주소를 입력해 주세요.',
  agree:   '이메일 수집 및 이용에 동의해 주세요.',
  fail:    '신청 처리 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.',
  noConf:  '이메일 신청 기능의 연결 설정을 확인해 주세요.'
};

const form  = document.getElementById('mail');
const input = document.getElementById('email');
const agree = document.getElementById('agree');
const btn   = document.getElementById('mailbtn');
const out   = document.getElementById('mailmsg');

if(form && input && agree && btn && out){
  /* supabase-js v2 를 ESM 으로 불러온다. 실패하면 REST 엔드포인트로 직접 보낸다.
     CDN 이 막힌 환경에서도 신청이 끊기지 않게 하기 위한 이중 경로다. */
  let client = null;
  if(CFG.SUPABASE_URL && CFG.SUPABASE_PUBLISHABLE_KEY){
    try{
      const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
      client = createClient(CFG.SUPABASE_URL, CFG.SUPABASE_PUBLISHABLE_KEY, {
        auth:{ persistSession:false }
      });
    }catch(e){
      console.warn('[orb] supabase-js 를 불러오지 못했습니다. REST 로 보냅니다.');
    }
  }

  const say = (kind, text) => {
    out.className = 'mail-msg ' + kind;
    out.textContent = text;
  };
  /* 브라우저 기본 검사보다 조금 더 좁게 본다. 최종 판정은 서버가 한다. */
  const looksLikeEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  /* 중복은 unique 제약 위반으로 온다. 원문 오류는 화면에 내보내지 않는다. */
  const isDuplicate = (err, status) =>
    status === 409 || err?.code === '23505' ||
    /duplicate key|already exists/i.test(err?.message || '');

  async function sendREST(email){
    const url = CFG.SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/' + TABLE;
    const res = await fetch(url, {
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        apikey: CFG.SUPABASE_PUBLISHABLE_KEY,
        Authorization:'Bearer ' + CFG.SUPABASE_PUBLISHABLE_KEY,
        Prefer:'return=minimal'
      },
      body: JSON.stringify({ email })
    });
    if(res.ok) return;
    let body = null;
    try{ body = await res.json(); }catch(_){}
    if(isDuplicate(body, res.status)) { const e = new Error('dup'); e.dup = true; throw e; }
    console.warn('[orb] waitlist insert 실패', res.status);
    throw new Error('fail');
  }

  let sending = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if(sending) return;                       /* 중복 클릭 방지 */

    const email = input.value.trim().toLowerCase();
    if(!email || !looksLikeEmail(email)){ say('no', MSG.email); input.focus(); return; }
    if(!agree.checked){ say('no', MSG.agree); agree.focus(); return; }
    if(!CFG.SUPABASE_URL || !CFG.SUPABASE_PUBLISHABLE_KEY){ say('no', MSG.noConf); return; }

    sending = true;
    btn.disabled = true;
    const label = btn.textContent;
    btn.textContent = '보내는 중…';
    say('', '');

    try{
      if(client){
        const { error } = await client.from(TABLE).insert({ email });
        if(error){
          if(isDuplicate(error)) { const x = new Error('dup'); x.dup = true; throw x; }
          console.warn('[orb] waitlist insert 실패', error.code || '');
          throw new Error('fail');
        }
      }else{
        await sendREST(email);
      }
      say('ok', MSG.ok);
      input.value = '';
      agree.checked = false;
      input.blur();
    }catch(err){
      say('no', err && err.dup ? MSG.dup : MSG.fail);
    }finally{
      sending = false;
      btn.disabled = false;
      btn.textContent = label;
    }
  });
}
