import { useEffect, useMemo, useState, type FormEvent } from "react";

type Niche =
  | "salon"
  | "clinic"
  | "courses"
  | "shop"
  | "cafe"
  | "services";

type Channel = "email" | "telegram" | "instagram";
type LeadStatus = "draft" | "ready" | "sent";

type Lead = {
  id: string;
  business: string;
  contactName: string;
  niche: Niche;
  city: string;
  email: string;
  telegram: string;
  instagram: string;
  note: string;
  status: LeadStatus;
};

type OfferConfig = {
  senderName: string;
  packageLabel: string;
  channel: Channel;
};

const STORAGE_KEY = "lumiora-outreach-v1";

const NICHES: { id: Niche; label: string }[] = [
  { id: "salon", label: "Салон краси" },
  { id: "clinic", label: "Клініка" },
  { id: "courses", label: "Курси" },
  { id: "shop", label: "Магазин" },
  { id: "cafe", label: "Кавʼярня / ресторан" },
  { id: "services", label: "Послуги" },
];

const PAIN: Record<Niche, string> = {
  salon: "заявки з Instagram і Direct губляться, а клієнти чекають відповіді годинами",
  clinic: "записи розкидані по дзвінках і месенджерах, частина лідів холоне",
  courses: "ліди з реклами остигають без швидкої кваліфікації й follow-up",
  shop: "менеджери вручну відповідають на наявність і статус замовлення",
  cafe: "бронювання й відгуки сипляться в різні чати без єдиного процесу",
  services: "комерційні запити залежать від памʼяті менеджера, а не від системи",
};

const SEED_LEADS: Lead[] = [
  {
    id: "1",
    business: "Beauty Lab",
    contactName: "Олена",
    niche: "salon",
    city: "Київ",
    email: "",
    telegram: "",
    instagram: "@beautylab.kyiv",
    note: "Активні в Instagram, багато stories",
    status: "draft",
  },
  {
    id: "2",
    business: "Dental Soft",
    contactName: "Андрій",
    niche: "clinic",
    city: "Львів",
    email: "hello@example.com",
    telegram: "",
    instagram: "",
    note: "Потрібен онлайн-запис",
    status: "draft",
  },
  {
    id: "3",
    business: "Skill Up School",
    contactName: "Марія",
    niche: "courses",
    city: "Одеса",
    email: "",
    telegram: "@skillup_admin",
    instagram: "",
    note: "Лідів багато з таргету",
    status: "draft",
  },
];

function nicheLabel(id: Niche) {
  return NICHES.find((n) => n.id === id)?.label ?? id;
}

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildDraft(lead: Lead, config: OfferConfig) {
  const who = lead.contactName.trim() || "команді";
  const niche = nicheLabel(lead.niche);
  const pain = PAIN[lead.niche];
  const from = config.senderName.trim() || "Lumiora";
  const pkg = config.packageLabel;

  if (config.channel === "email") {
    const subject = `${lead.business}: швидкий сайт/автоматизація під заявки`;
    const body = `Вітаю, ${who}!

Я з ${from}. Дивився(лась) на ${lead.business} (${niche}, ${lead.city}) і бачу типову точку втрат: ${pain}.

Пропоную зібрати ${pkg.toLowerCase()} під ваш процес за 5–14 днів:
• чистий офер і форма заявки
• сповіщення в Telegram для команди
• коротка інструкція після запуску

Можу показати 2–3 релевантні приклади і запропонувати слоти на 20-хвилинний дзвінок цього тижня.

Якщо актуально — просто відповіньте «так».

З повагою,
${from}
https://www.lumiora.uk`;
    return { subject, body, full: `Тема: ${subject}\n\n${body}` };
  }

  if (config.channel === "telegram") {
    const body = `Вітаю, ${who}! Це ${from}.

Побачив(ла) ${lead.business}. У ${niche.toLowerCase()} часто губиться частина заявок, коли все через чати вручну.

Можу зібрати ${pkg.toLowerCase()} під ваш процес (сайт/форма → Telegram) за 5–14 днів.
Якщо цікаво — надішлю 2 приклади і 3 слоти на короткий дзвінок.`;
    return { subject: "", body, full: body };
  }

  const body = `Привіт, ${who} 👋
Це ${from}. Зайшов(ла) на ${lead.instagram || lead.business}.

Бачу, що можна швидше закривати заявки з Direct: ${pkg.toLowerCase()} + сповіщення в Telegram.
Можу скинути короткий приклад і умови — зручно?`;
  return { subject: "", body, full: body };
}

function loadState(): { leads: Lead[]; config: OfferConfig } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { leads: SEED_LEADS, config: defaultConfig() };
    const parsed = JSON.parse(raw) as { leads?: Lead[]; config?: OfferConfig };
    return {
      leads: parsed.leads?.length ? parsed.leads : SEED_LEADS,
      config: { ...defaultConfig(), ...parsed.config },
    };
  } catch {
    return { leads: SEED_LEADS, config: defaultConfig() };
  }
}

function defaultConfig(): OfferConfig {
  return {
    senderName: "Lumiora",
    packageLabel: "Лендінг під заявки",
    channel: "email",
  };
}

export default function App() {
  const initial = useMemo(() => loadState(), []);
  const [leads, setLeads] = useState<Lead[]>(initial.leads);
  const [config, setConfig] = useState<OfferConfig>(initial.config);
  const [selectedId, setSelectedId] = useState(initial.leads[0]?.id ?? "");
  const [toast, setToast] = useState("");
  const [form, setForm] = useState({
    business: "",
    contactName: "",
    niche: "salon" as Niche,
    city: "Київ",
    email: "",
    telegram: "",
    instagram: "",
    note: "",
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ leads, config }));
  }, [leads, config]);

  const selected = leads.find((l) => l.id === selectedId) ?? leads[0];
  const draft = selected ? buildDraft(selected, config) : null;

  const stats = useMemo(() => {
    return {
      total: leads.length,
      ready: leads.filter((l) => l.status === "ready").length,
      sent: leads.filter((l) => l.status === "sent").length,
    };
  }, [leads]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  }

  function addLead(e: FormEvent) {
    e.preventDefault();
    if (!form.business.trim()) return;
    const lead: Lead = {
      id: uid(),
      business: form.business.trim(),
      contactName: form.contactName.trim(),
      niche: form.niche,
      city: form.city.trim() || "Україна",
      email: form.email.trim(),
      telegram: form.telegram.trim(),
      instagram: form.instagram.trim(),
      note: form.note.trim(),
      status: "draft",
    };
    setLeads((prev) => [lead, ...prev]);
    setSelectedId(lead.id);
    setForm({
      business: "",
      contactName: "",
      niche: form.niche,
      city: form.city,
      email: "",
      telegram: "",
      instagram: "",
      note: "",
    });
    showToast("Лід додано");
  }

  function markReady() {
    if (!selected) return;
    setLeads((prev) =>
      prev.map((l) => (l.id === selected.id ? { ...l, status: "ready" } : l)),
    );
    showToast("Чернетка готова до відправки");
  }

  async function copyDraft() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft.full);
      showToast("Скопійовано");
    } catch {
      showToast("Не вдалося скопіювати");
    }
  }

  function openSend() {
    if (!selected || !draft) return;

    if (config.channel === "email") {
      if (!selected.email) {
        showToast("Додай email у картку ліда");
        return;
      }
      const url = `mailto:${encodeURIComponent(selected.email)}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
      window.location.href = url;
      showToast("Відкрито лист — перевір і надішли вручну");
      return;
    }

    if (config.channel === "telegram") {
      const handle = selected.telegram.replace(/^@/, "");
      if (handle) {
        window.open(`https://t.me/${handle}`, "_blank", "noopener,noreferrer");
      }
      void copyDraft();
      showToast("Текст скопійовано — встав у Telegram");
      return;
    }

    const ig = selected.instagram.replace(/^@/, "");
    if (ig) {
      window.open(`https://instagram.com/${ig}`, "_blank", "noopener,noreferrer");
    }
    void copyDraft();
    showToast("Текст скопійовано — встав у Direct");
  }

  function markSent() {
    if (!selected) return;
    const ok = window.confirm(
      `Підтвердити, що пропозицію для «${selected.business}» уже надіслано?`,
    );
    if (!ok) return;
    setLeads((prev) =>
      prev.map((l) => (l.id === selected.id ? { ...l, status: "sent" } : l)),
    );
    showToast("Позначено як надіслано");
  }

  function removeLead(id: string) {
    setLeads((prev) => {
      const next = prev.filter((l) => l.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id ?? "");
      }
      return next;
    });
  }

  function generateAll() {
    setLeads((prev) =>
      prev.map((l) => (l.status === "sent" ? l : { ...l, status: "ready" })),
    );
    showToast("Усі чернетки підготовлено");
  }

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <div className="brand">
            lumiora <span>outreach</span>
          </div>
          <p>
            Напівавтомат для персональних пропозицій: готує текст під кожен
            бізнес. Відправку завжди підтверджуєш ти.
          </p>
        </div>
        <div className="btn-row">
          <button className="btn btn-ghost" type="button" onClick={generateAll}>
            Підготувати всі
          </button>
          <a
            className="btn btn-primary"
            href="https://www.lumiora.uk/contact"
            target="_blank"
            rel="noreferrer"
          >
            lumiora.uk
          </a>
        </div>
      </header>

      <div className="notice">
        Без масового автоспаму: інструмент не шле листи сам. Він збирає чернетки
        й відкриває email / профіль — ти перевіряєш і надсилаєш.
      </div>

      <div className="layout">
        <section className="panel">
          <h2>Ліди</h2>
          <div className="stats">
            <div className="stat">
              <b>{stats.total}</b>
              <span>усього</span>
            </div>
            <div className="stat">
              <b>{stats.ready}</b>
              <span>готові</span>
            </div>
            <div className="stat">
              <b>{stats.sent}</b>
              <span>надіслані</span>
            </div>
          </div>

          <form className="row" onSubmit={addLead}>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="business">Бізнес</label>
                <input
                  id="business"
                  value={form.business}
                  onChange={(e) => setForm({ ...form, business: e.target.value })}
                  placeholder="Назва компанії"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="contactName">Контакт</label>
                <input
                  id="contactName"
                  value={form.contactName}
                  onChange={(e) =>
                    setForm({ ...form, contactName: e.target.value })
                  }
                  placeholder="Імʼя"
                />
              </div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="niche">Ніша</label>
                <select
                  id="niche"
                  value={form.niche}
                  onChange={(e) =>
                    setForm({ ...form, niche: e.target.value as Niche })
                  }
                >
                  {NICHES.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="city">Місто</label>
                <input
                  id="city"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="hello@business.com"
                />
              </div>
              <div className="field">
                <label htmlFor="telegram">Telegram</label>
                <input
                  id="telegram"
                  value={form.telegram}
                  onChange={(e) => setForm({ ...form, telegram: e.target.value })}
                  placeholder="@username"
                />
              </div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="instagram">Instagram</label>
                <input
                  id="instagram"
                  value={form.instagram}
                  onChange={(e) =>
                    setForm({ ...form, instagram: e.target.value })
                  }
                  placeholder="@brand"
                />
              </div>
              <div className="field">
                <label htmlFor="note">Нотатка</label>
                <input
                  id="note"
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="Що помітив(ла)"
                />
              </div>
            </div>
            <button className="btn btn-primary" type="submit">
              Додати лід
            </button>
          </form>

          <div className="leads">
            {leads.map((lead) => (
              <button
                key={lead.id}
                type="button"
                className={`lead${selected?.id === lead.id ? " active" : ""}`}
                onClick={() => setSelectedId(lead.id)}
              >
                <strong>{lead.business}</strong>
                <small>
                  {nicheLabel(lead.niche)} · {lead.city}
                  {lead.contactName ? ` · ${lead.contactName}` : ""}
                </small>
                <span className={`status ${lead.status}`}>
                  {lead.status === "draft" && "чернетка"}
                  {lead.status === "ready" && "готово"}
                  {lead.status === "sent" && "надіслано"}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>Пропозиція</h2>
          {!selected ? (
            <p style={{ color: "var(--muted)" }}>Додай перший бізнес зліва.</p>
          ) : (
            <>
              <div className="meta">
                <span>{selected.business}</span>
                <span>{nicheLabel(selected.niche)}</span>
                <span>{selected.city}</span>
                {selected.note ? <span>{selected.note}</span> : null}
              </div>

              <div className="row">
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="sender">Від кого</label>
                    <input
                      id="sender"
                      value={config.senderName}
                      onChange={(e) =>
                        setConfig({ ...config, senderName: e.target.value })
                      }
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="package">Пакет</label>
                    <select
                      id="package"
                      value={config.packageLabel}
                      onChange={(e) =>
                        setConfig({ ...config, packageLabel: e.target.value })
                      }
                    >
                      <option>Лендінг під заявки</option>
                      <option>Сайт під ключ</option>
                      <option>Міні-додаток + Telegram</option>
                      <option>AI-автоматизація заявок</option>
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label>Канал</label>
                  <div className="chips" role="group" aria-label="Канал">
                    {(
                      [
                        ["email", "Email"],
                        ["telegram", "Telegram"],
                        ["instagram", "Instagram"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        className={`chip${config.channel === id ? " active" : ""}`}
                        onClick={() => setConfig({ ...config, channel: id })}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="draft-box" aria-live="polite">
                  {draft?.full}
                </div>

                <div className="btn-row">
                  <button className="btn btn-primary" type="button" onClick={openSend}>
                    Відкрити відправку
                  </button>
                  <button className="btn btn-ghost" type="button" onClick={copyDraft}>
                    Скопіювати
                  </button>
                  <button className="btn btn-ghost" type="button" onClick={markReady}>
                    Позначити готовим
                  </button>
                  <button className="btn btn-ghost" type="button" onClick={markSent}>
                    Я надіслав(ла)
                  </button>
                  <button
                    className="btn btn-ghost"
                    type="button"
                    onClick={() => removeLead(selected.id)}
                  >
                    Видалити лід
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
