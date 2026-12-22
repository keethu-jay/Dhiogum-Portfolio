# Dhiogo Machado

This is the portfolio website for Dhiogo Machado. It has four pages: Home, About, Portfolio, and Inquiries. The pictures are the paintings, drawings, and prints from the old site folder. The words and the picture list can be changed in a visual editor, then published. Messages sent through the inquiries form are saved so they can be read later.

The site is built to be hosted on Vercel. Vercel is the service that puts the website on the internet. Supabase is the service that stores the published pages and the messages people send.

## The four pages

- **Home** shows a few of the pictures at a large size.
- **About** is a short note about the work.
- **Portfolio** is the full set of pictures.
- **Inquiries** is a form. A visitor can send a name, an email, and a message.

Until a page is published, it shows the starter text that ships with the project.

## Change the words on a page

1. Open the site. On your own computer that address is `http://localhost:3000`. On the internet it will be the Vercel address.
2. Go to the page you want to change.
3. Add `/edit` to the end of the address. For example, the about page becomes `http://localhost:3000/about/edit`. The home page becomes `http://localhost:3000/edit`.
4. Enter the editor password.
5. Change the text in the editor. You can also add, remove, or reorder blocks. A Hyperlink block adds a link and an extra line. Inside a text block, a link looks like `[words](https://example.com)`. An Update block posts writing, a photo, or a banner. Add a page from the Menu list when you want a place for those posts.
6. The Menu list at the top of the editor adds a page, moves pages up and down, and shows a Visible switch on each page. Hidden pages stay out of the site menu. Home, About, Inquiries, Portfolio, and Thesis stay on the site. Extra pages can be removed.
7. Press **Publish**.

Publish saves that page into Supabase. The next time someone opens the normal address, they see the published version. If publish fails, the page is unchanged and a message explains what is missing. The usual causes are listed under "If saving does not work" below.

The page title in the editor is the title that shows in the browser tab.

## Read messages people send

1. Open your project on [supabase.com](https://supabase.com).
2. Open **Table Editor**.
3. Open the **inquiries** table.

Each row is one message, with the person's name, email, the message, and the time it was sent. Messages appear only after the database tables have been created and the secret key has been added. Those steps are below.

## See the site on your computer

You need Node.js installed. In this project folder, run:

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

The first command downloads the code the site depends on. The second command starts the site on your computer. It does not put the site on the internet. Stop it by pressing Ctrl+C in the same window.

Copy `.env.example` to a file named `.env` if that file does not exist yet, then fill in the Supabase and Resend values described below. Restart `npm run dev` after changing `.env`. The site can still be viewed without those values. It will show the starter pages, and publish and the inquiry form will not be able to save.

## Create the two tables

This is done once per Supabase project.

1. Open the project on [supabase.com](https://supabase.com).
2. Open **SQL Editor**.
3. Open the file `backend/database.sql` in this project, copy all of it, and paste it into the SQL editor.
4. Run it.

That creates two tables:

- **pages** holds the published version of each page.
- **inquiries** holds the messages from the form.

## The settings to copy

In Supabase, open **Project Settings**, then **API Keys**. Copy these into `.env` on your computer, and into the Vercel project settings when the site is deployed. Use these names exactly.

| Name in `.env` and on Vercel | What it is |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | The address of your Supabase project. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key. It starts with `sb_publishable_`. It is safe for the website to show this key. It can read published pages. |
| `SUPABASE_SECRET_KEY` | The secret key. It starts with `sb_secret_`. It stays on the server. Publishing a page and saving an inquiry both need it. |
| `RESEND_API_KEY` | The Resend API key. It stays on the server. Inquiry emails need it. |
| `INQUIRY_TO_EMAIL` | The inbox that receives inquiry emails. |
| `INQUIRY_FROM_EMAIL` | The sender address. Leave it empty to use `onboarding@resend.dev` until a domain is verified. |

Do not put the secret key or the Resend key in a message, a screenshot, or a public page. The file `.env` stays on your computer and is not part of the published code.

When the site has its own domain, verify that domain in Resend and change only `INQUIRY_FROM_EMAIL`.

A direct database connection string is not used by this site. The site talks to Supabase with the project URL and the two keys.

## Put the site on Vercel

1. Create a project on [vercel.com](https://vercel.com) and connect this folder.
2. Leave the root directory as the top of this project. Vercel should detect Next.js on its own.
3. Add the settings from the table above under the Vercel project's environment variables.
4. Deploy.

Vercel builds one website from this project. The pages people visit and the save actions are part of that same website. You do not create a separate backend project.

After it is deployed, editing works the same way: open a page on the live site and add `/edit` to the address.

## If saving does not work

- **Publish or the form says the key is missing.** `SUPABASE_SECRET_KEY` is empty, or the dev server was not restarted after it was added. On Vercel, add it in the project settings and deploy again.
- **The message says a table is missing.** Run `backend/database.sql` in the Supabase SQL editor.
- **The page still shows the starter text.** Publish from the editor at the `/edit` address. Looking at the page without `/edit` only shows the last published version.

## Who can change the site

Adding `/edit` to a page address asks for a password. That password is stored in Supabase as a hash, not in the website code. After a correct password, this browser can keep editing. The Password link at the top of the editor opens a small page where the password can be changed. Editing still requires a desktop-sized window.

## How the folders fit together

The project is one website, split so the visible parts and the saving parts are easy to find.

- **frontend** is what people see. `frontend/blocks` is each kind of section the editor can place, such as a title or a project list. `frontend/components` is the header, the footer, and the inquiry form. `frontend/editor` is the visual editor.
- **backend** is the saving and loading. It reads pages, publishes pages, and stores inquiries. `backend/database.sql` is the script that creates the tables. `backend/pages.ts` is the list of the four pages and the starter text.
- **app** is the list of addresses. Vercel and Next.js require this folder at the top of the project, so it stays here rather than inside `frontend` or `backend`. The files in it are short. They hand off to `frontend` for what to show and to `backend` for what to save.
- **proxy.ts** makes `/edit` open the editor. It stays at the top of the project because that is where Next.js looks for it.

A page address such as `/about` is handled by `app`, drawn by `frontend`, and filled with text loaded by `backend`. Publishing from the editor sends the page to `app/api/publish`, which asks `backend` to store it. The inquiry form sends a message to `app/api/inquiries` in the same way.

File names use lowercase words separated by hyphens, which is the usual style for a Next.js project. The blocks and form use capitalized names in the code, such as `TextBlock` and `InquiryForm`.
