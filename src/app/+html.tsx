// Web-only HTML shell (SDK 58 server rendering). headNodes carries each route's generateMetadata
// (link previews); bodyNodes is required for hydration. Runs on the server: no window/document here.
import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import type { PropsWithChildren } from "react";

export default function Root({ children }: PropsWithChildren) {
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();
  return (
    <html lang="pt-BR" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover" />
        <meta name="theme-color" content="#FFD74B" />
        {headNodes}
        <ScrollViewStyleReset />
        {/* yellow background + scrolling without a visible scrollbar (user preference) */}
        <style
          dangerouslySetInnerHTML={{
            __html:
              "body{background-color:#0E0B16}*{scrollbar-width:none;-ms-overflow-style:none}*::-webkit-scrollbar{display:none;width:0;height:0}",
          }}
        />
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
