// Sử dụng cho web động
async function fetchDataByTypes(types = ["products"]) {
  const { data, error } = await client
    .from("information")
    .select(
      `
        *,
        categories!information_category_id_fkey!inner(type)
      `
    )
    .in("categories.type", types);

  if (error) {
    console.error(error);
    return [];
  }

  return (data ?? []).map(({ categories, ...info }) => ({
    ...info,
    type: categories?.type ?? null,
  }));
}


// Lấy data theo id
async function fetchDataById(id) {
  const { data, error } = await client 
    .from("information")
    .select()
    .eq("id", id)
    .single();

    if (error) {
      console.error(error);
      return null;
    }

    return data;
}

// Lấy dữ liệu testimonials, kèm theo thông tin user qua truy vấn khóa ngoại
async function fetchTestimonials() {
    const { data, error } = await client.from("testimonials").select(`*,
        user:users!testimonials_author_id_fkey(*)`);

    if (error) {
        console.error(error);
        return [];
    }

    return (data ?? []).map(({ user, ...info }) => ({
        ...info,
        name: user?.name ?? "Anonymous",
        email: user?.email ?? null,
    }));
}

// Lấy danh mục theo loại, ví dụ: gallery, news, products
async function fetchCategoriesByType(type = "gallery") {
    const { data, error } = await client
        .from("categories")
        .select()
        .eq("type", type);

    if (error) {
        console.error(error);
        return [];
    }

    return data;
}

// Lấy dữ liệu gallery, thực chất là lấy thông tin có type = "gallery"
async function fetchGallery() {
    return fetchDataByTypes(["gallery"]);
}

// Lấy dữ liệu blogs, thực chất là lấy thông tin có type = "blogs"
async function fetchBlogsByCategoryId(categoryId = "All", page = 1, pageSize = 2) {
    const safeCategoryId = Number(categoryId);
    const safePage = Math.max(1, Number(page)||1);
    const safePageSize = Math.max(1, Number(pageSize)||2);

    const from = (safePage - 1) * safePageSize;
    const to = from + safePageSize - 1;


    let query = client
        .from("information")
        .select(
            `
            id,
            title,
            category_id,
            author_id,
            thumbpath,
            summary,
            created_at,
            author:users!information_author_id_fkey( id, name),
            category:categories!information_category_id_fkey!inner (id, name, type),
            comments:comments!comments_blog_id_fkey(id)
            `,
            { count: "exact" }, // lay tong so blogs de tinh so trang
        )

        .eq("category.type", "blogs")
        .order("created_at", { ascending: false });

    if (!Number.isNaN(safeCategoryId) && safeCategoryId > 0) {
        query = query.eq("category_id", safeCategoryId);
    }

    const { data, error, count } = await query.range(from, to);
    const totalItems = count ?? 0;
    const pageCount = Math.ceil(totalItems / safePageSize);
    const prePage = Math.max(1, safePage - 1);
    const nextPage = Math.min(pageCount, safePage + 1);

    if (error) {
        console.error(error);
        return {
          data: [],
          pagination: {
            currentPage: safePage,
            pageCount: 0,
            category: categoryId,
            size:2,
            prePage,
            nextPage,
        },
        error,
      };
    }
    return {
          data,
          pagination: {
            currentPage: safePage,
            pageCount,
            category: categoryId,
            size: 2,
            prePage,
            nextPage,
        },
        error,
      };
}

// Lấy chi tiết blog theo id, kèm theo thông tin tác giả, danh mục và comment
async function fetchBlogById(id) {
    const { data, error } = await client
        .from("information")
        .select(
            `
            id,
            title,
            category_id,
            author_id,
            imagepath,
            description,
            created_at,
            author:users!information_author_id_fkey(id, name),
            category:categories!information_category_id_fkey!inner(id, name),
            comments:comments!comments_blog_id_fkey(
                id,
                message,
                created_at,
                author:users!comments_author_id_fkey(id, name)
            )
            `
        )
        .eq("id", id)
        .order("created_at", { ascending: false, foreignTable: "comments" })
        .single();

    if (error) {
        console.error("Error fetching blog details", error);
        return null;
    }

    return data;
}

// Hàm dùng để thêm comment mới vào blog
async function sendMessage(name, email, subject, message) {
    const { error } = await client
        .from("contacts")
        .insert({ email, name, subject, message });

    if (error) throw error;
}

// Hàm tìm kiếm thông tin theo keyword, sẽ tìm kiếm trong title, summary và description, đồng thời loại trừ các category có id là 31, 32, 33, 34
async function fetchDataByKeyword(keyword) {
    const textSearch = (keyword || "").trim();
    const excluded = [31, 32, 33, 34];

    let query = client
        .from("information")
        .select(
            `
            id,
            title,
            summary,
            thumbpath
            `
        )
        .not("category_id", "in", `(${excluded.join(",")})`);

    if (textSearch) {
        query = query.or(
            `title.ilike.%${textSearch}%,summary.ilike.%${textSearch}%,description.ilike.%${textSearch}%`
        );
    }

    const { data, error } = await query;

    if (error) {
        console.error("Error searching data", error);
        return [];
    }

    return data;
}

// Hàm đăng ký người dùng mới, sau khi đăng ký thành công sẽ thêm thông tin tên người dùng vào bảng users
async function supabaseSignup(email, password, name) {
  let { data, error } = await client.auth.signUp({ email, password });
  if (error) throw error;

  ({ error } = await client.from("users").insert({
    id: data.user.id,
    name,
  }));

  if (error) throw error;
  return data;
}

client.auth.onAuthStateChange((event, session) => {
  initAuthUI(session);
});

// Hàm đăng nhập người dùng, sau khi đăng nhập thành công sẽ trả về session chứa thông tin user
function initAuthUI(session) {
  const isLogin = Boolean(session?.user);

  document
    .querySelectorAll(".isLogout")
    .forEach((item) => item.classList.toggle("hidden", isLogin));
  document
    .querySelectorAll(".isLogin")
    .forEach((item) => item.classList.toggle("hidden", !isLogin));
}


// Hàm đăng nhập người dùng, sau khi đăng nhập thành công sẽ trả về session chứa thông tin user
async function supabaseLogout() {
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

// Hàm đăng nhập người dùng, sau khi đăng nhập thành công sẽ trả về session chứa thông tin user
async function supabaseLogin(email, password) {
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
}