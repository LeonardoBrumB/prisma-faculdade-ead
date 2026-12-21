"use client";
import { useActionState } from "react";
import Link from "next/link";
import { changePassword, requestReset, confirmReset } from "@/lib/actions";
import { Msg } from "./Forms";

const L = ({ t, children }: { t: string; children: React.ReactNode }) => <label className="block text-sm font-bold">{t}<div className="mt-1.5">{children}</div></label>;

export function ChangePasswordForm() {
  const [s, act, pending] = useActionState(changePassword, undefined);
  return (
    <form key={s?.ok ?? "f"} action={act} className="space-y-4">
      <L t="Senha atual"><input name="current" type="password" autoComplete="current-password" required className="field" /></L>
      <L t="Nova senha (10 caracteres ou mais)"><input name="next" type="password" autoComplete="new-password" minLength={10} maxLength={200} required className="field" /></L>
      <L t="Repita a nova senha"><input name="again" type="password" autoComplete="new-password" minLength={10} maxLength={200} required className="field" /></L>
      <Msg s={s} />
      <button disabled={pending} className="btn btn-blue btn-pop">{pending ? "Salvando..." : "Trocar senha"}</button>
    </form>
  );
}

export function ResetForm() {
  const [a, actA, pendA] = useActionState(requestReset, undefined);
  const [b, actB, pendB] = useActionState(confirmReset, undefined);
  const email = b?.values?.email ?? a?.values?.email;
  const done = !!b?.ok;
  return (
    <div className="space-y-8">
      {!done && (
        <form action={actA} className="space-y-4">
          <L t="E-mail da sua conta"><input name="email" type="email" autoComplete="username" required defaultValue={email} className="field" /></L>
          {!a?.ok && <Msg s={a} />}
          <button disabled={pendA} className="btn btn-blue btn-pop">{pendA ? "Enviando..." : a?.ok ? "Enviar outro código" : "Enviar código"}</button>
        </form>
      )}
      {a?.ok && !done && (
        <form action={actB} className="space-y-4 border-t-2 border-line pt-8">
          <Msg s={{ ok: a.ok }} />
          {a.code && (
            <p className="rounded-xl border-2 border-dashed border-ink p-4 text-sm">
              <b>Modo demonstração:</b> como o site não envia e-mails de verdade, o código aparece aqui: <span className="font-display text-2xl font-extrabold tracking-widest">{a.code}</span>
            </p>
          )}
          <input type="hidden" name="email" value={a.values?.email ?? ""} />
          <L t="Código de 6 números"><input name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="one-time-code" required className="field" /></L>
          <L t="Nova senha (10 caracteres ou mais)"><input name="next" type="password" autoComplete="new-password" minLength={10} maxLength={200} required className="field" /></L>
          <Msg s={b?.error ? b : undefined} />
          <button disabled={pendB} className="btn btn-pink btn-pop">{pendB ? "Salvando..." : "Redefinir senha"}</button>
        </form>
      )}
      {done && (
        <div className="space-y-4">
          <Msg s={b} />
          <Link href="/entrar" className="btn btn-blue btn-pop">Ir para o login</Link>
        </div>
      )}
    </div>
  );
}
