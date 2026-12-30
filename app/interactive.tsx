"use client";
import { Component, useEffect, useState, useRef } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ChevronDown,
  ArrowUpRight,
  ArrowRight,
  Rotate3D,
  Plus,
  Minus,
} from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import { BrandLogo } from "./BrandLogo";
import { services, industries } from "./data";
const Stage = dynamic(() => import("./scene").then((m) => m.Stage), {
  ssr: false,
});
// Native disclosures keep the server-rendered links usable before hydration.
// Transfer an early selection to the existing React controls on first mount.
function useDisclosureHandoff() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return ready;
}
export function Header() {
  const path = usePathname();
  return <Navigation key={path} path={path} />;
}
function Navigation({ path }: { path: string }) {
  const ready = useDisclosureHandoff();
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLElement>(null);
  const disclosure = useRef<HTMLDetailsElement>(null);
  const home = useRef<HTMLAnchorElement>(null);
  const [mobile, set] = useState(false),
    [open, toggle] = useState(-1);
  useEffect(() => {
    const focusSection = () => {
      if (location.hash !== "#consultation") return;
      const section = document.getElementById("consultation");
      section?.focus({ preventScroll: true });
      section?.scrollIntoView({ block: "start" });
    };
    // A native tap may already have opened the disclosure before hydration.
    const raf = requestAnimationFrame(() => {
      set(!!disclosure.current?.open);
      const early =
        header.current?.querySelector<HTMLDetailsElement>(".early[open]");
      if (early && disclosure.current?.open)
        toggle(Number(early.dataset.index));
      focusSection();
    });
    window.addEventListener("hashchange", focusSection);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("hashchange", focusSection);
    };
  }, [path]);
  function close() {
    if (disclosure.current) disclosure.current.open = false;
    set(false);
    toggle(-1);
  }
  useEffect(() => {
    if (!mobile && open < 0) return;
    const outside = (e: Event) => {
      if (!header.current?.contains(e.target as Node)) close();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (mobile) {
        close();
        menu.current?.focus({ preventScroll: true });
      } else {
        document.getElementById("nav" + open)?.focus();
        toggle(-1);
      }
    };
    const screen = matchMedia("(max-width:980px)");
    screen.addEventListener("change", close);
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    window.addEventListener("hashchange", close);
    return () => {
      screen.removeEventListener("change", close);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
      window.removeEventListener("hashchange", close);
    };
  }, [mobile, open]);
  useEffect(() => {
    if (mobile) home.current?.focus({ preventScroll: true });
  }, [mobile]);
  return (
    <header
      ref={header}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) close();
      }}
    >
      <div className="wrap flex items-center justify-between">
        <BrandLogo />
        <details
          className="mobile-switch"
          ref={disclosure}
          suppressHydrationWarning
          onToggle={(e) => {
            set(e.currentTarget.open);
            toggle(-1);
          }}
        >
          <summary
            ref={menu}
            id="menu"
            aria-controls="primary-navigation"
            aria-label={mobile ? "Close menu" : "Open menu"}
            aria-expanded={mobile}
          >
            <i className="drawer-backdrop" aria-hidden="true" />
            <b aria-hidden="true">
              <span />
            </b>
          </summary>
        </details>
        <nav id="primary-navigation" aria-label="Main" className="panel">
          <Link ref={home} className="mobile-link" href="/">
            Home
          </Link>
          {[services, industries].map((list, i) => (
            <div key={i}>
              {!ready && (
                <details
                  suppressHydrationWarning
                  className="early"
                  name="categories"
                  data-index={i}
                >
                  <summary>
                    {i ? "Industries" : "Services"} <ChevronDown size={15} />
                  </summary>
                </details>
              )}
              <button
                id={"nav" + i}
                aria-controls={"category-" + i}
                aria-expanded={open === i}
                onClick={() => toggle(open === i ? -1 : i)}
              >
                {i ? "Industries" : "Services"}
                <ChevronDown size={15} />
              </button>
              <div className="drop" hidden={open !== i} id={"category-" + i}>
                <Link href={i ? "/industries" : "/services"}>
                  All {i ? "industries" : "services"} <ArrowRight size={17} />
                </Link>
                {list.map((s) => (
                  <Link key={s.url} href={s.url}>
                    {s.name}
                    <small>{s.desc.split(".")[0]}.</small>
                  </Link>
                ))}
              </div>
            </div>
          ))}
          <Link
            aria-current={path === "/partners" ? "page" : undefined}
            href="/partners"
          >
            Technology Partners
          </Link>
          <Link href="/about">About Us</Link>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Native fragment links support repeated visits. */}
          <a className="mobile-link mobile-expert" href="/#consultation">
            Talk to an Expert
            <ArrowUpRight size={18} />
          </a>
        </nav>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Native anchors repeat navigation to the same fragment. */}
        <a className="btn" href="/#consultation">
          Talk to an Expert
          <ArrowUpRight size={18} />
        </a>
      </div>
    </header>
  );
}
export type SceneProps = {
  hero: boolean;
  selected: number;
  choose: (i: number) => void;
  turn: number;
  width: number;
  active: boolean;
};
class SafeStage extends Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export function Journey({ children }: { children: React.ReactNode }) {
  const [selected, choose] = useState(-1);
  return (
    <div className="journey">
      <div className="wrap route">
        {children}
        <div className="track">
          <Sculpture hero selected={selected} choose={choose} />
        </div>
        <Selector control={{ selected, choose }} />
      </div>
    </div>
  );
}
export function Sculpture({
  hero = false,
  selected = -1,
  choose = () => {},
}: Partial<SceneProps>) {
  const el = useRef<HTMLDivElement>(null),
    [active, show] = useState(false),
    [width, resize] = useState(0),
    [turn, rotate] = useState(0),
    [ready, start] = useState(false);
  useEffect(() => {
    const node = el.current!,
      mq = matchMedia("(prefers-reduced-motion: reduce)");
    const low =
      navigator.hardwareConcurrency <= 2 ||
      ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ??
        8) <= 2;
    const probe = low
      ? null
      : document.createElement("canvas").getContext("webgl2");
    const web = !low && !!probe;
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
    const journey = node.closest<HTMLElement>(".journey");
    const track = node.parentElement!;
    const progress = () => {
      if (!journey || mq.matches) return;
      const mobile = innerWidth <= 800;
      const y = track.getBoundingClientRect().top;
      const span = mobile
        ? track.clientHeight - node.clientHeight
        : journey.querySelector(".hero")!.clientHeight;
      // Start as the heading moves away, ending at the existing service grid.
      const lead = mobile ? Math.max(0, y + scrollY - 80) : 0;
      const offset = mobile ? 80 + lead : 86;
      const value = Math.min(
        1,
        Math.max(0, (offset - y) / Math.max(span + lead, 1)),
      );
      journey.style.setProperty("--travel", String(value));
      node.style.setProperty("--spread", String(Math.sin(Math.PI * value)));
      node.classList.toggle("assembled", value > 0.82);
    };
    let frame = 0;
    const schedule = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          progress();
        });
    };
    progress();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", progress);
    const observer = new IntersectionObserver(([e]) => {
      node.classList.toggle("in-view", e.isIntersecting);
      show(e.isIntersecting);
      if (e.isIntersecting) start(true);
    });
    const sync = () => {
      resize(web && !mq.matches ? node.clientWidth : 0);
      if (mq.matches) {
        node.classList.remove("assembled");
        journey?.style.removeProperty("--travel");
      } else schedule();
    };
    const update = new ResizeObserver(sync);
    observer.observe(node);
    update.observe(node);
    mq.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", progress);
      observer.disconnect();
      update.disconnect();
      mq.removeEventListener("change", sync);
    };
  }, [hero]);
  return (
    <div ref={el} className={"art " + (hero ? "core" : "rack")}>
      <div
        aria-hidden
        className="stage"
        style={{
          backgroundImage: "url(/" + (hero ? "core" : "rack") + ".webp)",
        }}
      >
        {hero && (
          <div className="plates">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span
                key={i}
                style={{
                  backgroundImage: "url(/layer" + i + ".webp)",
                  transform:
                    "translateY(calc(var(--spread, 0) * " +
                    (i - 2.5) * 4 +
                    "%))",
                }}
              />
            ))}
          </div>
        )}
        {width > 0 && ready && (
          <SafeStage>
            <Stage {...{ width, hero, active, turn, selected, choose }} />
          </SafeStage>
        )}
      </div>
      {hero && width > 0 && (
        <button
          className="rotate"
          aria-label="Rotate technology core"
          onClick={() => rotate(turn + Math.PI / 2)}
        >
          <Rotate3D size={23} />
        </button>
      )}
    </div>
  );
}
export function Selector({
  industry = false,
  control,
}: {
  industry?: boolean;
  control?: Pick<SceneProps, "selected" | "choose">;
}) {
  const ready = useDisclosureHandoff();
  const sectionRef = useRef<HTMLElement>(null);
  const [local, update] = useState(industry ? 0 : -1),
    index = control?.selected ?? local,
    set = control?.choose ?? update,
    items = industry ? industries : services;
  const handoff = useRef(set);
  useEffect(() => {
    const section = sectionRef.current;
    const early = section?.querySelector<HTMLDetailsElement>(".early[open]");
    if (early && matchMedia("(max-width:980px)").matches) {
      const selected = Number(early.dataset.index);
      const frame = requestAnimationFrame(() => handoff.current(selected));
      return () => cancelAnimationFrame(frame);
    }
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        className={control ? "section choices" : "wrap split section"}
        id={industry ? "industries" : "services"}
      >
        {industry ? (
          <div className="photo">
            <Image
              key={index}
              src={"/" + items[index].i + ".jpg"}
              alt={items[index].name}
              fill
              sizes="(max-width:800px) 100vw,50vw"
            />
          </div>
        ) : (
          !control && <Sculpture selected={index} choose={set} />
        )}
        <div>
          <h2>
            {industry ? "Industries" : "Our Services"}
            <em>.</em>
          </h2>
          {items.map((s, i) => (
            <div className="row" key={s.url}>
              {!ready && (
                <details
                  name={industry ? "industry-list" : "service-list"}
                  suppressHydrationWarning
                  className="early"
                  open={index === i}
                  data-index={i}
                >
                  <summary>
                    {s.name}
                    <Plus />
                    <Minus />
                  </summary>
                </details>
              )}
              <button
                aria-controls={"item-" + s.i}
                aria-expanded={index === i}
                onClick={() => set(i === index && !industry ? -1 : i)}
              >
                {s.name}
                {index === i ? <Minus /> : <Plus />}
              </button>
              {(!ready || index === i) && (
                <motion.div
                  id={"item-" + s.i}
                  hidden={index !== i}
                  className="item-content"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <div className="mobile-detail">
                    <Image
                      src={"/" + s.i + ".jpg"}
                      alt={s.name}
                      width={480}
                      height={225}
                      sizes="(max-width:980px) 90vw, 1px"
                    />
                  </div>
                  <p>{s.desc}</p>
                  <ul className="mobile-detail">
                    {("skills" in s ? s.skills : s.uses)
                      .split("|")
                      .map((text) => (
                        <li key={text}>{text}</li>
                      ))}
                  </ul>
                  <Link className="more" href={s.url}>
                    Explore {industry ? "Industry" : "Service"}
                    <ArrowRight size={18} />
                  </Link>
                </motion.div>
              )}
            </div>
          ))}
        </div>
      </section>
    </MotionConfig>
  );
}
