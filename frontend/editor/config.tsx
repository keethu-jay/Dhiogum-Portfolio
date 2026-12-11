import type { Config } from "@puckeditor/core";
import type { Components, RootProps } from "@/backend/content-types";
import { Hero } from "@/frontend/blocks/hero";
import { PortfolioList } from "@/frontend/blocks/portfolio-list";
import { TextBlock } from "@/frontend/blocks/text-block";
import { InquiryForm } from "@/frontend/components/inquiry-form";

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
      components: ["Hero", "TextBlock"],
    },
    pages: {
      title: "Pages",
      components: ["PortfolioList", "InquirySection"],
    },
  },
  root: {
    fields: {
      title: { type: "text", label: "Page title" },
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
      label: "Text",
      fields: {
        heading: { type: "text" },
        body: { type: "textarea" },
        level: {
          type: "select",
          label: "Heading size",
          options: [
            { label: "Page title", value: "page" },
            { label: "Section", value: "section" },
          ],
        },
      },
      defaultProps: {
        heading: "Heading",
        body: "Write the section here.",
        level: "section",
      },
      render: ({ heading, body, level }) => (
        <TextBlock heading={heading} body={body} level={level} />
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
