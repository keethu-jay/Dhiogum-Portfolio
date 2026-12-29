# Dhiogo Machado

## What the site is

The portfolio website for Dhiogo Machado. It is built with Next.js, keeps its words, pictures, and messages in Supabase, sends inquiry email through Resend, and is hosted on Vercel. Once a day Vercel calls the site so the free Supabase project stays awake.

## Pages

- **Home** (`/`): a moving reel of the pictures.
- **About** (`/about`): the artist statement, a portrait, and contact details.
- **Portfolio** (`/portfolio`): every picture.
- **Thesis** (`/portfolio/thesis`): the thesis statement beside its pictures.
- **Inquiries** (`/inquiries`): a form for messages, and contact details.
- **Picture pages** (`/portfolio/work/...`): one picture with its title, medium, and year.

Pages added in the editor appear in the menu as well.

## How to edit

1. On a computer (not a phone), add `/edit` to a page address. For example `/edit` for Home or `/about/edit` for About.
2. Enter the editor password.
3. Change the page where you see it. Double-click words to rewrite them. Click or hover a picture to add, replace, crop, or remove pictures. On Home, the star chooses the picture the reel opens on.
4. The panel on the right changes colors and adds a Text box, Section, Hyperlink, or Inquiry form.
5. The bar at the top switches pages, adds a page with **+**, reorders or hides menu items, and has **Undo**.

Changes save by themselves and are live at once. There is no Publish button. If the bar says a change is not saved, press **Retry**. The one exception is a single picture page (`/portfolio/work/.../edit`), which has its own **Save** button.

Visiting a normal page signs you out of the editor, so the next `/edit` asks for the password again.

## Inquiries and Settings

In the editor, press the gear at the top right and choose **Inquiries**, **Viewers**, or **Password**. The same screen is at `/settings`.

The Inquiries tab lists every message. There you can delete a message, send a failed email again, and choose whether the email holds the whole inquiry or only a short notice. The top of Settings shows whether email is set up and how much storage is used.

## Run it on a computer

You need Node.js 22.6 or newer.

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` first and fill it in, then open [http://localhost:3000](http://localhost:3000). A copy on your computer uses the same database as the live site, so edits made there are real.

To run the checks: `npm run build`, then `npm run test:all`.

## Environment variables

| Name | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase, Project Settings, Data API: the project URL. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase, Project Settings, API Keys: the key that starts with `sb_publishable_`. |
| `SUPABASE_SECRET_KEY` | Supabase, Project Settings, API Keys: the key that starts with `sb_secret_`. Keep it private. |
| `RESEND_API_KEY` | Resend, API Keys. Keep it private. |
| `INQUIRY_TO_EMAIL` | The inbox that should receive inquiries. |
| `INQUIRY_FROM_EMAIL` | An address on a domain verified in Resend, under Domains. Leave it empty to use Resend's test sender, which only delivers to the email address of the Resend account. |

## Put it on Vercel

1. Run `npm run pack`. It makes a folder named `Dhiogum-Vercel-Upload` next to the project folder.
2. Sign in to Vercel, open [vercel.com/drop](https://vercel.com/drop), and upload the `Dhiogum-Vercel-Upload` folder.
3. In the Vercel project, open Settings, then Environment Variables, and paste in the six values above.
4. Deploy again so the values take effect.

To update the site's code later, run `npm run pack` again and drop the new folder onto the same project in the Vercel dashboard. Words and pictures do not need this.

## One-time database setup

The current Supabase project is already set up. For a new one, open its SQL Editor, paste in all of `backend/database.sql`, and run it. This creates the tables and picture storage, but no pictures and no editor password.

## After the first upload

1. Send a test inquiry from the live site and check that the email arrives.
2. Change a picture caption in the editor and confirm the live site shows it without a redeploy.
