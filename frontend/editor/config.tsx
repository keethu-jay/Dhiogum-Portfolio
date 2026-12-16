import type { Config } from "@puckeditor/core";
import type { Components, RootProps } from "@/backend/content-types";
import { Announcement } from "@/frontend/blocks/announcement";
import { Hero } from "@/frontend/blocks/hero";
import { Hyperlink } from "@/frontend/blocks/hyperlink";
import { PortfolioList } from "@/frontend/blocks/portfolio-list";
import { TextBlock } from "@/frontend/blocks/text-block";
import { TextBox } from "@/frontend/blocks/text-box";
import { InquiryForm } from "@/frontend/components/inquiry-form";
import { ImageField } from "@/frontend/editor/image-field";
import { PageLookField } from "@/frontend/editor/page-look-field";

/**
 * The blocks available in the visual editor, and the fields each one shows.
 * What a block looks like lives in frontend/blocks.
 * The first version of each page lives in backend/pages.ts.
 * Default values here are only used when a new block is dropped onto a page.
 */
export const editorConfig: Config<Components, RootProps> = {
  categories: {
    content: {
      title: "Content",
      components: ["Hero", "TextBlock", "Hyperlink", "Announcement"],
    },
    pages: {
      title: "Pages",
      components: ["PortfolioList", "InquirySection"],
    },
  },
  root: {
    fields: {
      title: { type: "text", label: "Page title" },
      kicker: { type: "custom", render: () => <></> },
      look: {
        type: "custom",
        label: "Colors and font",
        render: ({ value, onChange }) => <PageLookField value={value} onChange={onChange} />,
      },
    },
    defaultProps: {
      title: "Dhiogo Machado",
    },
    render: ({ children }) => <>{children}</>,
  },
  components: {
    Hero: {
      label: "Hero",
      fields: {
        eyebrow: { type: "text" },
        title: { type: "text" },
        summary: { type: "textarea" },
        buttonLabel: { type: "text", label: "Button label" },
        buttonHref: { type: "text", label: "Button link" },
      },
      defaultProps: {
        eyebrow: "Portfolio",
        title: "A quiet place for the work.",
        summary: "Short introduction for the home page.",
        buttonLabel: "See the portfolio",
        buttonHref: "/portfolio",
      },
      render: ({ eyebrow, title, summary, buttonLabel, buttonHref }) => (
        <Hero
          eyebrow={eyebrow}
          title={title}
          summary={summary}
          buttonLabel={buttonLabel}
          buttonHref={buttonHref}
        />
      ),
    },
    TextBlock: {
      label: "Section",
      fields: {
        heading: { type: "text", label: "Heading" },
        body: {
          type: "textarea",
          label: "Text",
        },
        level: { type: "custom", render: () => <></> },
        headingSize: { type: "number", label: "Heading size", min: 12, max: 160 },
        headingFont: {
          type: "select",
          label: "Heading font",
          options: [
            { label: "Clash Display", value: "Clash Display" },
            { label: "Space Grotesk", value: "Space Grotesk" },
            { label: "Georgia", value: "Georgia" },
          ],
        },
        headingColor: { type: "custom", render: () => <></> },
        layout: { type: "custom", render: () => <></> },
        x: { type: "custom", render: () => <></> },
        y: { type: "custom", render: () => <></> },
        width: { type: "custom", render: () => <></> },
        height: { type: "custom", render: () => <></> },
      },
      defaultProps: {
        heading: "Heading",
        body: "Write the section here.",
        level: "section",
        headingSize: 40,
        headingFont: "Clash Display",
      },
      render: ({ id, heading, body, level, headingSize, headingFont, headingColor, layout, x, y, width, height }) => (
        <TextBlock
          heading={heading}
          body={body}
          level={level}
          headingSize={headingSize}
          headingFont={headingFont}
          headingColor={headingColor}
          x={x}
          y={y}
          width={width}
          height={height}
          layout={String(id).startsWith("section-") ? undefined : layout}
        />
      ),
    },
    TextBox: {
      label: "Text box",
      fields: {
        text: { type: "textarea", label: "Text" },
        x: { type: "number", label: "Left" },
        y: { type: "number", label: "Top" },
        width: { type: "number", label: "Width" },
        height: { type: "number", label: "Height" },
        background: { type: "text", label: "Background" },
      },
      defaultProps: {
        text: "Text",
        x: 72,
        y: 72,
        width: 360,
        height: 160,
        background: "",
      },
      render: ({ text, x, y, width, height, background }) => (
        <TextBox text={text} x={x} y={y} width={width} height={height} background={background} />
      ),
    },
    Hyperlink: {
      label: "Hyperlink",
      fields: {
        label: { type: "text", label: "Link words" },
        href: { type: "text", label: "Web address" },
        note: { type: "textarea", label: "Extra text" },
      },
      defaultProps: {
        label: "Link",
        href: "https://",
        note: "",
      },
      render: ({ label, href, note }) => <Hyperlink label={label} href={href} note={note} />,
    },
    Announcement: {
      label: "Update",
      fields: {
        title: { type: "text" },
        date: { type: "text", label: "Date" },
        body: { type: "textarea", label: "Text" },
        image: {
          type: "custom",
          label: "Picture",
          render: ({ value, onChange }) => (
            <ImageField value={typeof value === "string" ? value : ""} onChange={onChange} />
          ),
        },
        layout: {
          type: "select",
          label: "Kind",
          options: [
            { label: "Text", value: "text" },
            { label: "Photo", value: "photo" },
            { label: "Banner", value: "banner" },
          ],
        },
      },
      defaultProps: {
        title: "Update",
        date: "",
        body: "",
        image: "",
        layout: "text",
      },
      render: ({ title, date, body, image, layout }) => (
        <Announcement title={title} date={date} body={body} image={image} layout={layout} />
      ),
    },
    PortfolioList: {
      label: "Artwork",
      fields: {
        heading: { type: "text" },
        intro: { type: "textarea" },
        linkLabel: { type: "text", label: "Link label" },
        linkHref: { type: "text", label: "Link address" },
        columns: {
          type: "select",
          label: "Columns",
          options: [
            { label: "One", value: "one" },
            { label: "Two", value: "two" },
          ],
        },
        works: {
          type: "array",
          arrayFields: {
            src: { type: "text", label: "Image address" },
            title: { type: "text" },
            year: { type: "text" },
            medium: { type: "text", label: "Medium" },
          },
          defaultItemProps: {
            src: "/artwork/fruit.jpg",
            title: "title",
            year: "year",
            medium: "medium",
          },
          getItemSummary: (item) => item.title || "Work",
        },
      },
      defaultProps: {
        heading: "Portfolio",
        intro: "",
        linkLabel: "",
        linkHref: "",
        columns: "two",
        works: [],
      },
      render: ({ heading, intro, linkLabel, linkHref, columns, works }) => (
        <PortfolioList
          heading={heading}
          intro={intro}
          linkLabel={linkLabel}
          linkHref={linkHref}
          columns={columns}
          works={works}
        />
      ),
    },
    InquirySection: {
      label: "Inquiry form",
      fields: {
        heading: { type: "text" },
        body: { type: "textarea" },
      },
      defaultProps: {
        heading: "Inquiries",
        body: "Send a note about a project or collaboration.",
      },
      render: ({ heading, body }) => <InquiryForm heading={heading} body={body} />,
    },
  },
};
