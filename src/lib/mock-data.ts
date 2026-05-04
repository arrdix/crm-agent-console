import type { LucideIcon } from "lucide-react";
import {
  Calendar,
  CheckCircle,
  FileText,
  MessageCircle,
  UserCheck,
  XCircle,
  Zap,
} from "lucide-react";

export type Tone = "accent" | "success" | "warn" | "error" | "purple" | "blue" | "muted";

export type DocumentTemplateType =
  | "offering_letter"
  | "invoice"
  | "promotional_letter"
  | "custom";

export type DocumentTemplateElement = {
  id: string;
  kind: "heading" | "paragraph" | "table" | "signature" | "spacer";
  label: string;
  content: string;
};

export type MockDocumentTemplate = {
  id: string;
  organizationId: string;
  documentType: DocumentTemplateType;
  name: string;
  templateJson: {
    description: string;
    elements: DocumentTemplateElement[];
  };
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
};

export type StarterDocumentTemplateType = Exclude<DocumentTemplateType, "custom">;

export type MockStarterDocumentTemplate = {
  id: string;
  documentType: StarterDocumentTemplateType;
  name: string;
  description: string;
  accent: string;
  templateJson: {
    description: string;
    elements: DocumentTemplateElement[];
  };
};

export const metrics = [
  { label: "Active conversations", value: "47", delta: "+12%", tone: "accent" as Tone, data: [40, 55, 45, 60, 52, 70, 65, 80, 72, 88, 76, 92] },
  { label: "Qualified leads", value: "34%", delta: "+8%", tone: "success" as Tone, data: [30, 28, 35, 42, 38, 50, 45, 55, 60, 52, 68, 74] },
  { label: "Bot resolution", value: "96%", delta: "+3%", tone: "purple" as Tone, data: [68, 70, 72, 75, 74, 80, 82, 86, 84, 88, 90, 96] },
];

export const events: Array<{ time: string; title: string; detail: string; icon: LucideIcon; tone: Tone }> = [
  { time: "14:32", title: "AI qualified lead", detail: "Arjun Mehta -> High Intent", icon: Zap, tone: "accent" },
  { time: "14:28", title: "Meeting booked", detail: "Sofia Torres / 3pm Tomorrow", icon: Calendar, tone: "success" },
  { time: "14:21", title: "Handoff to agent", detail: "Luis -> Riya Kapoor", icon: UserCheck, tone: "purple" },
  { time: "14:17", title: "New conversation", detail: "+971 50 234 5678", icon: MessageCircle, tone: "blue" },
  { time: "14:09", title: "RAG doc retrieved", detail: "pricing_2025.pdf - chunk #3", icon: FileText, tone: "muted" },
  { time: "13:55", title: "Unanswered question", detail: "What is your refund policy?", icon: XCircle, tone: "warn" },
  { time: "13:38", title: "Deal closed", detail: "Omar Al-Farsi - $1,200", icon: CheckCircle, tone: "success" },
];

export const chats = [
  { name: "Arjun Mehta", phone: "+91 98100 23456", intent: "High Intent", tone: "accent" as Tone, summary: "Asked for enterprise pricing and implementation timeline.", time: "14:32", unread: 2 },
  { name: "Sofia Torres", phone: "+34 612 345 678", intent: "Booked", tone: "success" as Tone, summary: "Demo booked through calendar integration.", time: "14:28", unread: 0 },
  { name: "Omar Al-Farsi", phone: "+971 50 234 5678", intent: "Support", tone: "warn" as Tone, summary: "Needs invoice and subscription status.", time: "14:20", unread: 1 },
  { name: "Priya Nair", phone: "+91 77100 98765", intent: "Medium Intent", tone: "blue" as Tone, summary: "Comparing plans and asking for security docs.", time: "13:44", unread: 0 },
  { name: "Luis Fernandez", phone: "+52 55 1000 2211", intent: "Handoff", tone: "muted" as Tone, summary: "Requested a human agent for procurement review.", time: "13:21", unread: 0 },
  { name: "Yuki Tanaka", phone: "+81 80 1111 2233", intent: "High Intent", tone: "accent" as Tone, summary: "Asked if WhatsApp flows support Japanese.", time: "12:58", unread: 1 },
];

export const messages = [
  { role: "user" as const, text: "Hi, we are evaluating WhatsApp automation for our sales team.", time: "14:29" },
  { role: "ai" as const, text: "I can help with that. How many agents and monthly conversations should we plan for?", time: "14:29", latency: "0.8s" },
  { role: "user" as const, text: "Around 25 agents and 12k conversations. Do you have enterprise pricing?", time: "14:31" },
  { role: "ai" as const, text: "Yes. Based on your scale, the enterprise plan is recommended. I found the current pricing brief and can book a demo with our specialist.", time: "14:32", latency: "1.1s" },
];

export const leads = [
  { name: "Arjun Mehta", company: "TechSpark Pvt Ltd", phone: "+91 98100 23456", source: "Instagram Ad", date: "Apr 28", stage: "High Intent", tone: "accent" as Tone, value: "$18,400", docs: ["pricing_2025.pdf", "enterprise_faq.docx", "onboarding_guide.pdf"] },
  { name: "Sofia Torres", company: "Bloom Agency", phone: "+34 612 345 678", source: "WhatsApp Link", date: "Apr 27", stage: "Booked", tone: "success" as Tone, value: "$8,200", docs: ["demo_deck.pdf", "case_studies.pdf"] },
  { name: "Omar Al-Farsi", company: "Gulf Retail Co.", phone: "+971 50 234 5678", source: "Referral", date: "Apr 27", stage: "Support", tone: "warn" as Tone, value: "$4,500", docs: ["api_docs.pdf", "integration_guide.docx"] },
  { name: "Priya Nair", company: "Finflow Labs", phone: "+91 77100 98765", source: "Google Ad", date: "Apr 26", stage: "Medium Intent", tone: "blue" as Tone, value: "$11,900", docs: ["product_overview.pdf", "pricing_2025.pdf"] },
  { name: "Luis Fernandez", company: "Creativo Studio", phone: "+52 55 1000 2211", source: "Organic", date: "Apr 25", stage: "Handoff", tone: "muted" as Tone, value: "$3,100", docs: ["terms.pdf"] },
];

export const knowledgeSources = [
  { name: "pricing_2025.pdf", size: "2.4 MB", status: "indexed", chunks: 128 },
  { name: "enterprise_faq.docx", size: "890 KB", status: "indexed", chunks: 46 },
  { name: "onboarding_guide.pdf", size: "5.1 MB", status: "indexed", chunks: 221 },
  { name: "case_studies.pdf", size: "3.2 MB", status: "indexing", chunks: 88 },
  { name: "security_whitepaper.pdf", size: "1.1 MB", status: "indexing", chunks: 34 },
  { name: "api_docs.pdf", size: "4.7 MB", status: "queued", chunks: 0 },
];

export const unanswered = [
  { question: "What is your refund policy?", count: 4, date: "Today" },
  { question: "Do you support UAE data residency?", count: 2, date: "Today" },
  { question: "Can I train on voice notes?", count: 7, date: "Yesterday" },
  { question: "How do agent handoffs work after hours?", count: 3, date: "Apr 27" },
];

export const automationRules = [
  { trigger: "Message received after 10:00 PM", action: "Send auto-reply and create morning follow-up", active: true },
  { trigger: "Lead asks for pricing", action: "Retrieve pricing_2025.pdf and qualify budget", active: true },
  { trigger: "Customer confirms demo", action: "Create Google Calendar event", active: true },
  { trigger: "Payment link requested", action: "Generate Stripe checkout link", active: false },
];

export const integrations = [
  { name: "Stripe", description: "Payment links & invoice status lookup", status: "Live key ...4421", active: true },
  { name: "Google Calendar", description: "Real-time availability & booking", status: "team@company.com", active: true },
  { name: "Calendly", description: "Booking links in chat flow", status: "Connected", active: false },
  { name: "Zapier", description: "Webhook triggers & CRM sync", status: "Webhook URL active", active: true },
];

export const staff = [
  { name: "Riya Kapoor", role: "Admin", initials: "RK", tone: "accent" as Tone, handoff: "94%", avgResponse: "42s", resolved: 128 },
  { name: "James Osei", role: "Agent", initials: "JO", tone: "blue" as Tone, handoff: "88%", avgResponse: "1m 08s", resolved: 96 },
  { name: "Mei Lin", role: "Agent", initials: "ML", tone: "purple" as Tone, handoff: "91%", avgResponse: "56s", resolved: 111 },
  { name: "Carlos Vega", role: "Agent", initials: "CV", tone: "success" as Tone, handoff: "84%", avgResponse: "1m 21s", resolved: 74 },
  { name: "Ayesha Bint Salem", role: "Agent", initials: "AS", tone: "warn" as Tone, handoff: "79%", avgResponse: "1m 44s", resolved: 62 },
];

export const documentTemplates: MockDocumentTemplate[] = [
  {
    id: "tpl-offer-standard",
    organizationId: "mock-organization",
    documentType: "offering_letter",
    name: "Standard Offer Letter",
    templateJson: {
      description: "General offer document for qualified leads.",
      elements: [
        { id: "offer-title", kind: "heading", label: "Title", content: "Offering Letter for {{lead_name}}" },
        { id: "offer-intro", kind: "paragraph", label: "Intro", content: "Prepared for {{company_name}} by {{agent_name}}." },
        { id: "offer-table", kind: "table", label: "Offer Items", content: "{{offer_items_table}}" },
        { id: "offer-close", kind: "signature", label: "Signature", content: "Approved by {{sender_name}}" },
      ],
    },
    isDefault: true,
    createdAt: "2026-04-10T08:20:00.000Z",
    updatedAt: "2026-05-02T10:35:00.000Z",
  },
  {
    id: "tpl-invoice-retainer",
    organizationId: "mock-organization",
    documentType: "invoice",
    name: "Retainer Invoice",
    templateJson: {
      description: "Invoice layout for recurring retainers.",
      elements: [
        { id: "invoice-title", kind: "heading", label: "Title", content: "Invoice {{invoice_number}}" },
        { id: "invoice-recipient", kind: "paragraph", label: "Recipient", content: "Bill to {{company_name}} at {{company_address}}." },
        { id: "invoice-table", kind: "table", label: "Line Items", content: "{{offer_items_table}}" },
        { id: "invoice-total", kind: "paragraph", label: "Total", content: "Amount due: {{offer_total}}" },
      ],
    },
    isDefault: false,
    createdAt: "2026-03-28T07:10:00.000Z",
    updatedAt: "2026-04-30T15:05:00.000Z",
  },
  {
    id: "tpl-promo-spring",
    organizationId: "mock-organization",
    documentType: "promotional_letter",
    name: "Spring Promotion Letter",
    templateJson: {
      description: "Campaign-ready promotional PDF for warm leads.",
      elements: [
        { id: "promo-title", kind: "heading", label: "Headline", content: "A focused offer for {{company_name}}" },
        { id: "promo-body", kind: "paragraph", label: "Body", content: "Hi {{lead_name}}, here is a limited package based on your current needs." },
        { id: "promo-validity", kind: "paragraph", label: "Validity", content: "Valid until {{offer_valid_until}}." },
      ],
    },
    isDefault: false,
    createdAt: "2026-04-18T11:00:00.000Z",
    updatedAt: "2026-04-26T12:45:00.000Z",
  },
  {
    id: "tpl-custom-onboarding",
    organizationId: "mock-organization",
    documentType: "custom",
    name: "Onboarding Checklist",
    templateJson: {
      description: "Custom PDF shell for kickoff documents.",
      elements: [
        { id: "custom-title", kind: "heading", label: "Title", content: "{{company_name}} Onboarding" },
        { id: "custom-meta", kind: "paragraph", label: "Meta", content: "Prepared on {{today_date}} for {{lead_name}}." },
        { id: "custom-next", kind: "paragraph", label: "Next Steps", content: "Next call: {{next_meeting_time}}." },
      ],
    },
    isDefault: false,
    createdAt: "2026-02-14T09:30:00.000Z",
    updatedAt: "2026-04-12T08:15:00.000Z",
  },
];

export const starterDocumentTemplates: MockStarterDocumentTemplate[] = [
  {
    id: "starter-offer-consultative",
    documentType: "offering_letter",
    name: "Proposal konsultatif",
    description: "Proposal yang hangat dan berorientasi relasi, berisi konteks pelanggan, rekomendasi, tabel paket, dan penutup persetujuan.",
    accent: "Konsultatif",
    templateJson: {
      description: "Disiapkan setelah penggalian kebutuhan untuk menjelaskan kecocokan sebelum detail komersial.",
      elements: [
        { id: "starter-offer-consultative-title", kind: "heading", label: "Judul", content: "Proposal untuk {{company_name}}" },
        { id: "starter-offer-consultative-recipient", kind: "paragraph", label: "Penerima", content: "Disiapkan untuk {{lead_name}} di {{company_name}}." },
        { id: "starter-offer-consultative-intro", kind: "paragraph", label: "Pembuka", content: "Halo {{lead_name}}, terima kasih sudah berbagi tentang area yang ingin ditingkatkan oleh {{company_name}} dalam alur kerja pelanggan. Berdasarkan percakapan tersebut, proposal ini berfokus pada paket yang menurut kami memberikan jalur paling jelas untuk dijalankan." },
        { id: "starter-offer-consultative-fit", kind: "paragraph", label: "Rekomendasi", content: "Kami merekomendasikan untuk memulai dengan paket di bawah ini karena cakupannya jelas, memberikan kemampuan inti terlebih dahulu kepada tim Anda, dan tetap membuka ruang untuk berkembang setelah alur kerja terbukti berjalan." },
        { id: "starter-offer-consultative-table", kind: "table", label: "Paket yang direkomendasikan", content: "{{offer_items_table}}" },
        { id: "starter-offer-consultative-next", kind: "paragraph", label: "Alur persetujuan", content: "Proposal ini berlaku sampai {{offer_valid_until}}. Jika paket ini sudah sesuai, persetujuan dapat dikonfirmasi melalui balasan dan kami akan menyiapkan langkah berikutnya." },
        { id: "starter-offer-consultative-signature", kind: "signature", label: "Tanda tangan", content: "{{sender_name}}" },
      ],
    },
  },
  {
    id: "starter-offer-executive",
    documentType: "offering_letter",
    name: "Ringkasan eksekutif",
    description: "Tata letak singkat untuk pengambil keputusan, berfokus pada anggaran, cakupan, dan jadwal panggilan berikutnya.",
    accent: "Ringkas",
    templateJson: {
      description: "Penawaran ringkas untuk pembeli yang membutuhkan syarat komersial utama terlebih dahulu.",
      elements: [
        { id: "starter-offer-executive-title", kind: "heading", label: "Judul", content: "Penawaran komersial untuk {{company_name}}" },
        { id: "starter-offer-executive-summary", kind: "paragraph", label: "Ringkasan", content: "Dokumen ini merangkum cakupan yang disepakati, periode implementasi, dan syarat komersial." },
        { id: "starter-offer-executive-table", kind: "table", label: "Komersial", content: "{{offer_items_table}}" },
        { id: "starter-offer-executive-total", kind: "paragraph", label: "Total", content: "Estimasi investasi: {{offer_total}}" },
        { id: "starter-offer-executive-signature", kind: "signature", label: "Persetujuan", content: "Disiapkan oleh {{agent_name}}" },
      ],
    },
  },
  {
    id: "starter-offer-implementation",
    documentType: "offering_letter",
    name: "Paket implementasi",
    description: "Penawaran dari calon pelanggan menuju rapat awal, berisi langkah orientasi awal dan tabel hasil kerja.",
    accent: "Implementasi",
    templateJson: {
      description: "Cocok untuk penawaran yang mencakup penyiapan, integrasi, dan dukungan implementasi.",
      elements: [
        { id: "starter-offer-implementation-title", kind: "heading", label: "Judul", content: "Penawaran implementasi untuk {{lead_name}}" },
        { id: "starter-offer-implementation-plan", kind: "paragraph", label: "Rencana", content: "Kami akan mengonfigurasi alur kerja yang diminta dan menyiapkan tim Anda untuk mulai beroperasi." },
        { id: "starter-offer-implementation-table", kind: "table", label: "Hasil kerja", content: "{{offer_items_table}}" },
        { id: "starter-offer-implementation-meeting", kind: "paragraph", label: "Rapat awal", content: "Rekomendasi rapat awal: {{next_meeting_time}}" },
        { id: "starter-offer-implementation-signature", kind: "signature", label: "Penanggung jawab", content: "{{sender_name}}" },
      ],
    },
  },
  {
    id: "starter-promo-seasonal",
    documentType: "promotional_letter",
    name: "Promo seasonal",
    description: "Surat promosi berbasis kampanye dengan jendela promo, penekanan expiry, tabel paket, dan CTA yang jelas.",
    accent: "Kampanye",
    templateJson: {
      description: "Cocok untuk warm lead saat promosi berjalan dalam periode terbatas.",
      elements: [
        { id: "starter-promo-seasonal-title", kind: "heading", label: "Headline", content: "Promo terbatas untuk {{company_name}}" },
        { id: "starter-promo-seasonal-intro", kind: "paragraph", label: "Pembuka", content: "Halo {{lead_name}}, kami menyiapkan paket promosi ini sebagai tindak lanjut dari minat yang sudah disampaikan." },
        { id: "starter-promo-seasonal-offer", kind: "paragraph", label: "Periode promo", content: "Periode promo berlaku sampai {{offer_valid_until}}." },
        { id: "starter-promo-seasonal-table", kind: "table", label: "Paket promosi", content: "{{offer_items_table}}" },
        { id: "starter-promo-seasonal-close", kind: "paragraph", label: "CTA", content: "Jika paket ini sesuai, balas konfirmasi sebelum periode promo berakhir agar tim kami dapat mengamankan alokasi dan langkah aktivasi." },
        { id: "starter-promo-seasonal-signature", kind: "signature", label: "Tanda tangan", content: "{{sender_name}}" },
      ],
    },
  },
  {
    id: "starter-promo-winback",
    documentType: "promotional_letter",
    name: "Win-back lead",
    description: "Surat reaktivasi yang ringkas untuk lead dorman, dengan paket lebih ringan dan langkah lanjut sederhana.",
    accent: "Reaktivasi",
    templateJson: {
      description: "Dipakai saat membuka kembali percakapan lama atau peluang yang sempat tertunda.",
      elements: [
        { id: "starter-promo-winback-title", kind: "heading", label: "Headline", content: "{{lead_name}}, kami siapkan opsi yang lebih ringan" },
        { id: "starter-promo-winback-body", kind: "paragraph", label: "Catatan reaktivasi", content: "Kami memahami percakapan sebelumnya sempat berhenti. Karena itu, paket ini dibuat lebih sederhana agar lebih mudah ditinjau kembali oleh {{company_name}}." },
        { id: "starter-promo-winback-summary", kind: "paragraph", label: "Ringkasan", content: "Paket ini berlaku sampai {{offer_valid_until}} dan dapat dikonfirmasi tanpa mengulang proses dari awal." },
        { id: "starter-promo-winback-table", kind: "table", label: "Opsi reaktivasi", content: "{{offer_items_table}}" },
        { id: "starter-promo-winback-close", kind: "paragraph", label: "Langkah lanjut", content: "Balas dengan paket yang ingin diprioritaskan, lalu {{sender_name}} akan menyiapkan langkah berikutnya." },
        { id: "starter-promo-winback-signature", kind: "signature", label: "Tanda tangan", content: "{{sender_name}}" },
      ],
    },
  },
  {
    id: "starter-promo-partner",
    documentType: "promotional_letter",
    name: "Referral partner",
    description: "Surat promosi berbasis referral dengan pengakuan sumber lead, framing relasi, tabel paket, dan tanda tangan.",
    accent: "Referral",
    templateJson: {
      description: "Cocok untuk lead yang datang dari partner, pelanggan lama, atau jaringan referral.",
      elements: [
        { id: "starter-promo-partner-title", kind: "heading", label: "Headline", content: "Tindak lanjut referral untuk {{company_name}}" },
        { id: "starter-promo-partner-source", kind: "paragraph", label: "Sumber", content: "Terima kasih sudah terhubung melalui {{lead_source}}." },
        { id: "starter-promo-partner-intro", kind: "paragraph", label: "Pembuka", content: "Halo {{lead_name}}, kami menyiapkan ringkasan paket ini agar {{company_name}} dapat meninjau opsi yang relevan dengan konteks referral tersebut." },
        { id: "starter-promo-partner-table", kind: "table", label: "Paket referral", content: "{{offer_items_table}}" },
        { id: "starter-promo-partner-validity", kind: "paragraph", label: "Validitas", content: "Penawaran ini berlaku sampai {{offer_valid_until}}." },
        { id: "starter-promo-partner-close", kind: "paragraph", label: "Langkah lanjut", content: "Kami siap melanjutkan dengan proses yang paling nyaman bagi tim Anda." },
        { id: "starter-promo-partner-signature", kind: "signature", label: "Tanda tangan", content: "{{sender_name}}" },
      ],
    },
  },
  {
    id: "starter-invoice-ledger",
    documentType: "invoice",
    name: "Invoice Ledger",
    description: "Standard invoice klasik dengan tabel sebagai pusat dokumen, garis tipis, detail penerima, total, dan catatan pembayaran.",
    accent: "Ledger",
    templateJson: {
      description: "Invoice formal B2B yang familiar bagi tim keuangan dan mudah diaudit.",
      elements: [
        { id: "starter-invoice-ledger-title", kind: "heading", label: "Judul", content: "Invoice {{invoice_number}}" },
        { id: "starter-invoice-ledger-bill-to", kind: "paragraph", label: "Ditagihkan kepada", content: "Ditagihkan kepada {{company_name}} di {{company_address}}." },
        { id: "starter-invoice-ledger-meta", kind: "paragraph", label: "Tanggal", content: "Terbit {{today_date}} dan jatuh tempo {{invoice_due_date}}." },
        { id: "starter-invoice-ledger-table", kind: "table", label: "Rincian tagihan", content: "{{invoice_items_table}}" },
        { id: "starter-invoice-ledger-total", kind: "paragraph", label: "Total", content: "Total tagihan: {{invoice_total}}" },
        { id: "starter-invoice-ledger-notes", kind: "paragraph", label: "Catatan pembayaran", content: "{{payment_notes}}" },
        { id: "starter-invoice-ledger-signature", kind: "signature", label: "Penanggung jawab", content: "{{agent_name}}" },
      ],
    },
  },
  {
    id: "starter-invoice-studio",
    documentType: "invoice",
    name: "Invoice Studio",
    description: "Standard invoice modern editorial dengan whitespace lega, tipografi kuat, dan blok total yang menonjol.",
    accent: "Studio",
    templateJson: {
      description: "Invoice premium untuk bisnis jasa, agency, konsultan, atau vendor yang ingin tampil lebih editorial.",
      elements: [
        { id: "starter-invoice-studio-title", kind: "heading", label: "Judul", content: "Invoice {{invoice_number}}" },
        { id: "starter-invoice-studio-bill-to", kind: "paragraph", label: "Ditagihkan kepada", content: "Ditagihkan kepada {{company_name}} untuk pekerjaan yang sudah diselesaikan." },
        { id: "starter-invoice-studio-meta", kind: "paragraph", label: "Tanggal", content: "Terbit {{today_date}} dan jatuh tempo {{invoice_due_date}}." },
        { id: "starter-invoice-studio-table", kind: "table", label: "Item tagihan", content: "{{invoice_items_table}}" },
        { id: "starter-invoice-studio-total", kind: "paragraph", label: "Total", content: "Total tagihan: {{invoice_total}}" },
        { id: "starter-invoice-studio-notes", kind: "paragraph", label: "Catatan pembayaran", content: "{{payment_notes}}" },
        { id: "starter-invoice-studio-signature", kind: "signature", label: "Penanggung jawab", content: "{{agent_name}}" },
      ],
    },
  },
  {
    id: "starter-invoice-bureau",
    documentType: "invoice",
    name: "Invoice Bureau",
    description: "Standard invoice administratif yang tegas, efisien, dan cepat dipindai untuk procurement serta operasional.",
    accent: "Bureau",
    templateJson: {
      description: "Invoice kantor profesional dengan susunan informasi yang padat dan mudah diproses.",
      elements: [
        { id: "starter-invoice-bureau-title", kind: "heading", label: "Judul", content: "Invoice {{invoice_number}}" },
        { id: "starter-invoice-bureau-bill-to", kind: "paragraph", label: "Ditagihkan kepada", content: "Ditagihkan kepada {{company_name}} di {{company_address}}." },
        { id: "starter-invoice-bureau-meta", kind: "paragraph", label: "Tanggal", content: "Terbit {{today_date}} dan jatuh tempo {{invoice_due_date}}." },
        { id: "starter-invoice-bureau-table", kind: "table", label: "Rincian tagihan", content: "{{invoice_items_table}}" },
        { id: "starter-invoice-bureau-total", kind: "paragraph", label: "Total", content: "Total tagihan: {{invoice_total}}" },
        { id: "starter-invoice-bureau-notes", kind: "paragraph", label: "Catatan pembayaran", content: "{{payment_notes}}" },
        { id: "starter-invoice-bureau-signature", kind: "signature", label: "Penanggung jawab", content: "{{agent_name}}" },
      ],
    },
  },
];
