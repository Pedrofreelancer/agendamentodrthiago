// ============================================
//  script.js - Sistema de agendamento Dr. Thiago
//  Desenvolvido por Aurora (Engenharia de Software)
// ============================================

// ⚙️ CONFIGURAÇÃO DO SUPABASE
const SUPABASE_URL = "https://umbvenizmwacculqjczn.supabase.co";  // 🔹 coloque sua URL
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVtYnZlbml6bXdhY2N1bHFqY3puIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAzOTc1MDQsImV4cCI6MjA3NTk3MzUwNH0.mayAFdJqjoGqy9hG0nWRAkgpG3QuAmwbuw-TWH88HIE";               // 🔹 coloque sua chave anon
const WHATSAPP_PHONE_E164 = "+5534999871890";             // 🔹 WhatsApp do Dr. Thiago

// Inicializa conexão com o Supabase
const { createClient } = window.supabase;
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Atualiza link do WhatsApp e ano do rodapé
document.getElementById("waTop").href = `https://wa.me/${WHATSAPP_PHONE_E164.replace("+", "")}`;
document.getElementById("year").textContent = new Date().getFullYear();

// ============================================
//  GERADOR DE HORÁRIOS (8h às 18h, de 30 em 30 min)
// ============================================
const timeSelect = document.createElement("select");
timeSelect.id = "time";
timeSelect.name = "time";
timeSelect.required = true;

for (let h = 8; h <= 18; h++) {
  for (let m of [0, 30]) {
    const hora = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    const opt = document.createElement("option");
    opt.value = hora;
    opt.textContent = hora;
    timeSelect.appendChild(opt);
  }
}
document.querySelector('input[type="time"]').replaceWith(timeSelect);

// ============================================
//  FUNÇÕES DE BANCO
// ============================================

// Busca horários ocupados do Supabase
async function getHorariosOcupados(data) {
  const inicio = new Date(`${data}T00:00:00Z`);
  const fim = new Date(`${data}T23:59:59Z`);
  const { data: rows, error } = await supabase
    .from("appointments")
    .select("appt_at")
    .gte("appt_at", inicio.toISOString())
    .lte("appt_at", fim.toISOString());
  if (error) console.error(error);
  return rows ? rows.map(r => r.appt_at.slice(11, 16)) : [];
}

// Marca horário como ocupado no Supabase
async function salvarHorario(nome, telefone, data, hora) {
  const appt_at = new Date(`${data}T${hora}:00Z`);
  const { error } = await supabase.from("appointments").insert([
    { patient_name: nome, phone: telefone, appt_at },
  ]);
  return !error;
}

// Atualiza a lista de horários disponíveis
async function atualizarHorarios(data) {
  const ocupados = await getHorariosOcupados(data);
  for (let opt of timeSelect.options) {
    if (ocupados.includes(opt.value)) {
      opt.textContent = `${opt.value} (indisponível)`;
      opt.disabled = true;
    } else {
      opt.textContent = opt.value;
      opt.disabled = false;
    }
  }
}

// ============================================
//  EVENTOS DO FORMULÁRIO
// ============================================

document.getElementById("date").addEventListener("change", (e) => {
  const data = e.target.value;
  if (data) atualizarHorarios(data);
});

document.getElementById("form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const nome = document.getElementById("name").value.trim();
  const telefone = document.getElementById("phone").value.trim();
  const data = document.getElementById("date").value;
  const hora = document.getElementById("time").value;
  const status = document.getElementById("status");

  if (!nome || !telefone || !data || !hora) {
    status.textContent = "Por favor, preencha todos os campos.";
    status.className = "status err";
    return;
  }

  status.textContent = "Salvando agendamento...";
  status.className = "status";

  const sucesso = await salvarHorario(nome, telefone, data, hora);

  if (!sucesso) {
    status.textContent = "Este horario ja foi agendado.";
    status.className = "status err";
    return;
  }

  status.textContent = "Agendamento confirmado! Redirecionando...";
  status.className = "status ok";

  const msg = encodeURIComponent(
    `Olá Dr. Thiago! 👋\nSou ${nome} (${telefone}).\nAgendei ${data} às ${hora}.\nPoderia confirmar, por favor?`
  );
  const linkWA = `https://wa.me/${WHATSAPP_PHONE_E164.replace("+", "")}?text=${msg}`;

  setTimeout(() => (window.location.href = linkWA), 1000);
});
