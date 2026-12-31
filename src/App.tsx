import { For, Show, createMemo, createSignal } from "solid-js";

type Lesson = {
  id: string; category: "ACCESS" | "DELIVERY"; number: string; title: string;
  subtitle: string; summary: string; tags: string[]; sections: { heading: string; body: string; code?: string; note?: string }[];
};
const lessons: Lesson[] = [
  {
    id: "rbac", category: "ACCESS", number: "01", title: "RBAC, 인증과 인가", subtitle: "누구인지 확인한 다음, 무엇을 할 수 있는지 결정한다.",
    summary: "인증(Authentication)과 인가(Authorization)를 분리하고, 토큰·역할·리소스 정책이 각 계층에서 어떻게 연결되는지 살펴봅니다.",
    tags: ["Authentication", "Authorization", "JWT", "Least privilege"],
    sections: [
      { heading: "인증과 인가의 경계", body: "인증은 요청 주체의 신원을 확인하는 과정이고, 인가는 확인된 주체가 특정 리소스와 작업에 접근할 수 있는지 판단하는 과정입니다. JWT는 서명된 클레임을 전달하는 형식이지, 그 자체가 권한 정책은 아닙니다.", note: "JWT의 서명 검증은 위변조 여부를 확인합니다. 권한 변경이 즉시 반영되어야 한다면 짧은 만료 시간, 서버 측 세션/폐기 목록, 정책 재조회 등을 함께 고려하세요." },
      { heading: "EKS Kubernetes RBAC", body: "EKS에서는 AWS IAM 인증으로 클러스터에 들어오는 사용자·역할의 신원을 확인하고, Kubernetes RBAC의 Role/ClusterRole과 RoleBinding/ClusterRoleBinding으로 Kubernetes API 작업 범위를 제한합니다. IAM 인증이 성공했다고 모든 Kubernetes 리소스에 접근할 수 있는 것은 아닙니다.", code: "apiVersion: rbac.authorization.k8s.io/v1\nkind: Role\nmetadata:\n  namespace: team-a\n  name: pod-reader\nrules:\n  - apiGroups: [\"\"]\n    resources: [\"pods\"]\n    verbs: [\"get\", \"list\", \"watch\"]", note: "Role은 네임스페이스 범위, ClusterRole은 클러스터 범위의 권한 정의에 사용합니다. 실제 EKS 접근 구성은 Access Entries와 정책 연결, Kubernetes RBAC 바인딩을 함께 점검하세요." },
      { heading: "Spring Security와 AOP", body: "Spring Security는 SecurityFilterChain에서 URL/HTTP 요청 단위 접근을 먼저 제한하고, @PreAuthorize 같은 메서드 보안으로 서비스 메서드의 권한을 세밀하게 검사할 수 있습니다. AOP는 횡단 관심사(감사 로그, 공통 검증 등)를 분리하는 데 유용하지만, 핵심 인가를 임의의 커스텀 Aspect 하나에만 맡기기보다 Spring Security의 메서드 보안 기능을 우선 고려합니다.", code: "@EnableMethodSecurity\n\n@PreAuthorize(\"hasRole('ADMIN') or #ownerId == authentication.name\")\npublic Document readDocument(String ownerId) {\n    return documentService.find(ownerId);\n}", note: "메서드 보안은 프록시 기반이므로 같은 객체 내부의 self-invocation에서는 적용되지 않을 수 있습니다. 호출 경로와 테스트를 확인하세요." },
      { heading: "Supabase, Lambda와 익명 토큰", body: "Supabase의 anon 키는 공개 클라이언트 식별용 키이며 비밀 권한 토큰이 아닙니다. 실제 데이터 접근은 사용자 JWT와 Postgres Row Level Security(RLS) 정책으로 제한해야 합니다. Lambda도 익명 요청을 허용하더라도 API Gateway의 throttling/WAF, 입력 검증, 짧은 수명의 서명 토큰 또는 제한된 capability, 리소스별 정책으로 남용과 권한 상승을 막아야 합니다.", code: "alter table public.notes enable row level security;\n\ncreate policy \"read own notes\"\non public.notes for select\nto authenticated\nusing (auth.uid() = user_id);", note: "클라이언트에 service_role 키나 AWS 자격 증명을 노출하지 마세요. 익명 사용자에게 발급한 토큰도 만료·범위·재발급·폐기 정책이 필요합니다." },
      { heading: "권한 설계 체크리스트", body: "기본 거부(deny by default), 최소 권한(least privilege), 서버 측 검증, 리소스 소유권 검사, 권한 변경 감사 로그, 토큰 만료와 키 회전을 기본 원칙으로 삼습니다. 역할(Role)만으로 부족한 경우 속성 기반(ABAC) 또는 리소스 소유권 정책을 함께 적용하세요.", note: "UI에서 버튼을 숨기는 것은 사용자 경험일 뿐 보안 경계가 아닙니다. API와 데이터 계층에서 반드시 재검증해야 합니다." }
    ]
  },
  {
    id: "helm", category: "DELIVERY", number: "02", title: "EKS와 Helm으로 ALB 운영", subtitle: "Kubernetes 리소스를 선언적으로 패키징하고 배포한다.",
    summary: "Helm chart의 구조와 values 분리부터 AWS Load Balancer Controller, Ingress, ALB 생성 흐름과 운영 시 주의점을 정리합니다.",
    tags: ["EKS", "Helm", "AWS Load Balancer Controller", "Ingress"],
    sections: [
      { heading: "Helm은 무엇을 해결하나", body: "Helm은 Kubernetes 매니페스트를 Chart로 패키징하고 values로 환경별 설정을 분리하는 패키지 매니저입니다. 템플릿 렌더링, 릴리스 이력, 업그레이드와 롤백을 일관된 명령으로 관리할 수 있습니다.", code: "my-app/\n├── Chart.yaml\n├── values.yaml\n├── templates/\n│   ├── deployment.yaml\n│   ├── service.yaml\n│   └── ingress.yaml\n└── values-prod.yaml", note: "Helm은 AWS 리소스를 직접 생성하는 도구가 아닙니다. Kubernetes 리소스를 배포하고, 컨트롤러가 이를 감지해 AWS 리소스를 조정하도록 연결합니다." },
      { heading: "ALB 생성 흐름", body: "클러스터에 AWS Load Balancer Controller를 설치하고 IAM 권한(IRSA 또는 EKS Pod Identity)을 연결합니다. Ingress에 ingressClassName: alb와 필요한 annotations를 선언하면 Controller가 이를 감지해 ALB·리스너·타깃 그룹 등을 구성하고 Kubernetes Service/Pod로 트래픽을 전달합니다.", code: "apiVersion: networking.k8s.io/v1\nkind: Ingress\nmetadata:\n  name: web\n  annotations:\n    alb.ingress.kubernetes.io/scheme: internet-facing\n    alb.ingress.kubernetes.io/target-type: ip\nspec:\n  ingressClassName: alb\n  rules:\n    - http:\n        paths:\n          - path: /\n            pathType: Prefix\n            backend:\n              service:\n                name: web\n                port:\n                  number: 80", note: "Controller가 서브넷을 자동 탐지하려면 일반적으로 public/private subnet discovery용 태그가 올바르게 설정되어야 합니다. 보안 그룹, 인증서, 헬스 체크도 함께 확인하세요." },
      { heading: "Chart 배포와 검증", body: "배포 전 helm lint와 helm template으로 문법·렌더링 결과를 확인하고, 배포 후 helm status/history, kubectl describe ingress, Controller 로그, AWS 콘솔의 ALB 상태를 교차 확인합니다.", code: "helm lint ./charts/web\nhelm template web ./charts/web -f values-prod.yaml\nhelm upgrade --install web ./charts/web \\\n  --namespace production --create-namespace \\\n  -f values-prod.yaml --wait --timeout 5m", note: "--wait는 Kubernetes 리소스가 준비될 때까지 기다리는 옵션입니다. ALB DNS가 실제로 준비되었는지, 외부 DNS/TLS까지 정상인지 별도 확인이 필요합니다." },
      { heading: "운영에서 자주 놓치는 부분", body: "Helm release가 성공해도 ALB가 정상 라우팅한다는 뜻은 아닙니다. Ingress 이벤트, target group health, readiness probe, Service selector/port, subnet 태그, IAM 권한, Controller 버전을 단계별로 점검하세요. 여러 Ingress가 하나의 ALB를 공유한다면 group.name과 우선순위, 보안 경계도 명시적으로 설계해야 합니다.", note: "Controller가 관리하는 ALB 리소스를 콘솔에서 수동 변경하면 선언 상태와 실제 상태가 어긋날 수 있습니다. 가능한 한 Helm values와 Kubernetes 리소스를 단일 변경 경로로 유지하세요." },
      { heading: "배포 전후 체크리스트", body: "Chart lint 및 template 렌더링, values 환경 분리, IAM 최소 권한, subnet 태그, Ingress class, Service endpoint, readiness/liveness probe, ALB target health, DNS/TLS, 롤백 절차를 확인합니다." }
    ]
  }
];

function App() {
  const [active, setActive] = createSignal("rbac");
  const [expanded, setExpanded] = createSignal(0);
  const [query, setQuery] = createSignal("");
  const [copied, setCopied] = createSignal("");
  const lesson = createMemo(() => lessons.find(item => item.id === active())!);
  const filtered = createMemo(() => lesson().sections.filter(section =>
    !query() || (section.heading + " " + section.body + " " + (section.code ?? "")).toLowerCase().includes(query().toLowerCase())
  ));
  const selectLesson = (id: string) => { setActive(id); setExpanded(0); setQuery(""); };
  const copyCode = async (code: string, heading: string) => {
    try { await navigator.clipboard.writeText(code); setCopied(heading); window.setTimeout(() => setCopied(""), 1600); }
    catch { setCopied("clipboard-error"); }
  };
  return (
    <div class="app-shell">
      <header class="topbar"><a class="brand" href="#top"><span class="brand-mark">A</span><span>ACCESS<span class="brand-muted"> / RELEASE</span></span></a><div class="top-meta"><span class="live-dot"></span> CLOUD ENGINEERING NOTES <span class="meta-divider">·</span> TIL 2026</div><a class="github-link" href="https://github.com/IrisDasio/rbac-helm-til" target="_blank" rel="noreferrer">SOURCE <span>↗</span></a></header>
      <main id="top">
        <section class="hero">
          <div class="hero-copy"><div class="eyebrow"><span>FIELD NOTES</span><i></i> SECURITY & PLATFORM ENGINEERING</div><h1>Control access.<br/><em>Ship with confidence.</em></h1><p class="hero-description">접근 제어부터 클라우드 네이티브 배포까지.<br/>운영 환경에서 연결되는 개념을 인터랙티브 노트로 정리합니다.</p><div class="hero-actions"><a class="primary-action" href="#study">학습 시작 <span>↓</span></a><span class="hero-caption">02 TOPICS <b>·</b> HANDS-ON CONCEPTS</span></div></div>
          <div class="hero-visual" aria-label="Access control and deployment flow illustration"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="visual-core"><span>POLICY</span><strong>↗</strong><small>CONTROL PLANE</small></div><div class="float-node node-a"><span class="node-icon">⌘</span><span>IDENTITY<small>verified</small></span></div><div class="float-node node-b"><span class="node-icon">◇</span><span>PERMISSION<small>scoped</small></span></div><div class="float-node node-c"><span class="node-icon">⬡</span><span>DELIVERY<small>declarative</small></span></div><div class="visual-label">TRUST IS<br/>A DESIGN</div></div>
        </section>
        <section class="topic-strip" id="study"><div class="strip-label">EXPLORE TOPICS <span>01 — 02</span></div><div class="topic-tabs"><For each={lessons}>{item => <button classList={{"topic-tab":true, selected:active()===item.id}} onClick={() => selectLesson(item.id)}><span class="tab-number">{item.number}</span><span>{item.title}</span><span class="tab-arrow">↗</span></button>}</For></div></section>
        <section class="study-layout">
          <aside class="lesson-aside"><div class="aside-kicker">CURRENT MODULE</div><div class="module-number">{lesson().number}<span> / 02</span></div><div class="module-category">{lesson().category} TRACK</div><h2>{lesson().title}</h2><p>{lesson().subtitle}</p><div class="tag-list"><For each={lesson().tags}>{tag => <span>#{tag}</span>}</For></div><div class="aside-bottom"><span class="aside-line"></span><span>LEARN · APPLY · VERIFY</span></div></aside>
          <div class="lesson-content"><div class="content-heading"><div><div class="aside-kicker">LEARNING PATH / {lesson().number}</div><h2>핵심 개념 <span>정리</span></h2></div><label class="search-box"><span>⌕</span><input value={query()} onInput={e => setQuery(e.currentTarget.value)} placeholder="이 모듈에서 검색..." aria-label="학습 내용 검색"/></label></div><p class="lesson-summary">{lesson().summary}</p>
            <div class="accordion-list"><For each={filtered()}>{(section, index) => <article classList={{"lesson-card":true, open:expanded()===index()}}><button class="lesson-toggle" onClick={() => setExpanded(expanded()===index() ? -1 : index())} aria-expanded={expanded()===index()}><span class="section-index">{String(index()+1).padStart(2,"0")}</span><span class="section-title">{section.heading}</span><span class="toggle-symbol">{expanded()===index() ? "−" : "+"}</span></button><div class="section-panel" classList={{visible:expanded()===index()}}><div class="section-inner"><p>{section.body}</p><Show when={section.code}><div class="code-wrap"><div class="code-top"><span>EXAMPLE / YAML · JAVA · SQL</span><button onClick={() => copyCode(section.code!,section.heading)}>{copied()===section.heading ? "COPIED ✓" : "COPY ↗"}</button></div><pre><code>{section.code}</code></pre></div></Show><Show when={section.note}><div class="insight"><span>↳</span><p>{section.note}</p></div></Show></div></div></article>}</For><Show when={filtered().length===0}><div class="empty-state">검색 결과가 없습니다. 다른 키워드로 검색해 보세요.</div></Show></div>
            <div class="content-footer"><span>END OF MODULE</span><button onClick={() => {selectLesson(active()==="rbac" ? "helm" : "rbac"); document.getElementById("study")?.scrollIntoView({behavior:"smooth"});}}> {active()==="rbac" ? "다음 모듈: EKS & HELM" : "처음 모듈: RBAC"} <span>→</span></button></div>
          </div>
        </section>
      </main>
      <footer><span>ACCESS / RELEASE <b>·</b> CLOUD ENGINEERING TIL</span><span>BUILT WITH SOLID <b>✳</b> DEPLOYED ON GITHUB PAGES</span></footer>
    </div>
  );
}
export default App;