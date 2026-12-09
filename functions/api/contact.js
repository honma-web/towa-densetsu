/**
 * Cloudflare Pages Functions : POST /api/contact
 *
 * 現在は制作見本のため「無効」です。環境変数 CONTACT_ENABLED が "true" でない限り、
 * 何も送信・保存せずに 503 を返します（送信成功を偽装しません）。
 *
 * 本番で有効化する場合（Resend の例）:
 *   1. Cloudflare Pages のプロジェクト設定 > 環境変数 に以下を登録
 *        CONTACT_ENABLED = "true"
 *        RESEND_API_KEY  = （Resend の API キー：Secret として登録）
 *        CONTACT_TO      = 受信先メールアドレス
 *        CONTACT_FROM    = 送信元（Resend で認証済みドメインのアドレス）
 *   2. index.html の <form ... data-enabled="false"> を data-enabled="true" に変更
 *   3. 必要に応じて Cloudflare Turnstile などのスパム対策を追加
 */

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const wantsHtml = (request) => !(request.headers.get('Accept') || '').includes('application/json');

const htmlPage = (message, status) =>
  new Response(
    `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>お問い合わせ｜東和電設株式会社</title></head><body style="font-family:sans-serif;padding:40px;line-height:1.8;color:#102B3D"><p>${message}</p><p><a href="/#contact">お問い合わせへ戻る</a></p></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  );

const reply = (request, ok, message, status) =>
  wantsHtml(request) ? htmlPage(message, status) : json({ ok, message }, status);

export async function onRequestPost({ request, env }) {
  if (env.CONTACT_ENABLED !== 'true') {
    return reply(request, false, '本サイトは制作見本のため、送信機能は無効になっています。入力内容は送信・保存されていません。', 503);
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(request, false, '送信内容を読み取れませんでした。', 400);
  }

  const get = (k) => String(form.get(k) || '').trim().slice(0, 5000);
  const data = {
    company: get('company'),
    name: get('name'),
    email: get('email'),
    tel: get('tel'),
    message: get('message'),
    agree: form.get('agree') ? true : false,
  };

  if (!data.name || !data.email || !data.message || !data.agree || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return reply(request, false, '必須項目をご確認ください。', 400);
  }

  if (!env.RESEND_API_KEY || !env.CONTACT_TO || !env.CONTACT_FROM) {
    return reply(request, false, '送信設定が完了していません。', 500);
  }

  const text = [
    `会社名: ${data.company || '-'}`,
    `お名前: ${data.name}`,
    `メール: ${data.email}`,
    `電話番号: ${data.tel || '-'}`,
    '',
    data.message,
  ].join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM,
      to: [env.CONTACT_TO],
      reply_to: data.email,
      subject: `【Webお問い合わせ】${data.company ? data.company + ' ' : ''}${data.name} 様`,
      text,
    }),
  });

  if (!res.ok) {
    return reply(request, false, '送信できませんでした。時間をおいて再度お試しください。', 502);
  }
  return reply(request, true, 'お問い合わせを受け付けました。', 200);
}

export async function onRequest() {
  return json({ ok: false, message: 'Method Not Allowed' }, 405);
}
