import { Navigation } from "../Navigation";
import { ThemeProvider } from "../ThemeProvider";
import { Router } from "wouter";

export default function NavigationExample() {
  return (
    <ThemeProvider>
      <Router>
        <Navigation />
      </Router>
    </ThemeProvider>
  );
}
