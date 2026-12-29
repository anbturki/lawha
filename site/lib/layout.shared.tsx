import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { BrandMark } from "~/components/brand-mark";
import { appName, repositoryUrl } from "./shared";

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="brand">
          <BrandMark />
          {appName}
        </span>
      ),
    },
    githubUrl: repositoryUrl,
  };
}
