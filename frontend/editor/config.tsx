import type { Config } from "@puckeditor/core";
import type { Components, RootProps } from "@/backend/content-types";
import { Hyperlink } from "@/frontend/blocks/hyperlink";
import { TextBlock } from "@/frontend/blocks/text-block";
import { TextBox } from "@/frontend/blocks/text-box";
import { InquiryForm } from "@/frontend/components/inquiry-form";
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
      components: ["TextBlock", "Hyperlink"],
    },
    pages: {
      title: "Pages",
      components: ["InquirySection"],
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
