"use client";

/** Barra fixa no rodapé com Salvar / Desfazer e a mensagem do último salvamento. */
export function SaveBar({
  dirty,
  pending,
  onSave,
  onUndo,
  msg,
  label = "Salvar",
}: {
  dirty: boolean;
  pending: boolean;
  onSave: () => void;
  onUndo: () => void;
  msg: { error?: string; info?: string };
  label?: string;
}) {
  return (
    <div className="savebar">
      <button
        className="btn"
        type="button"
        disabled={!dirty || pending}
        onClick={onSave}
      >
        {pending ? "Salvando…" : label}
      </button>
      {dirty ? (
        <button
          className="ghost"
          type="button"
          disabled={pending}
          onClick={onUndo}
        >
          Desfazer alterações
        </button>
      ) : null}
      {msg.error ? (
        <span className="alert" role="alert" style={{ margin: 0 }}>
          {msg.error}
        </span>
      ) : (
        <span className="fine" role="status">
          {dirty ? "Alterações não salvas." : (msg.info ?? "Tudo salvo.")}
        </span>
      )}
    </div>
  );
}
