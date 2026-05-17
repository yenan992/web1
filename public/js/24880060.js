const SUPABASE_URL = 'https://osjhhsgdhmshywiaktoi.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_7KP0aLzbP6uXGqCYjYqLIQ_e994-R8p';

const { createClient } = supabase;
const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/*-- Hàm này dùng để render view với Handlebars */
function renderView(templateId, viewId, data) {
  let source = document.querySelector(`#${templateId}`).innerHTML;
  let template = Handlebars.compile(source);
  document.querySelector(`#${viewId}`).innerHTML = template({ data });
}

// Hàm tìm kiếm dữ liệu với điều kiện loại trừ một số category_id và tìm kiếm theo text
async function subscribe(email) {
    const { error } = await client.from("subscriptions").insert({ email });
    if (error) throw error;
}


// Hàm đăng xuất người dùng
function handleLogoutButton() {
  document.querySelectorAll(".logout-btn").forEach((btn) => {
    btn.onclick = async () => {
      try {
        await supabaseLogout();
      } catch (error) {
        alert(`Logout Error: ${error.message}`);
      }
    };
  });
}

async function initPage() {
  handleLogoutButton();
}