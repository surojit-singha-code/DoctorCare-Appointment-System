import { useEffect } from "react";
import { BRAND } from "../constants/brand";

export function usePageTitle(pageTitle) {
  useEffect(() => {
    document.title = BRAND.getPageTitle(pageTitle);
    return () => {
      document.title = BRAND.appName;
    };
  }, [pageTitle]);
}
