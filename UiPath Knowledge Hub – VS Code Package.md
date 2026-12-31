# UiPath Knowledge Hub | Content and VS Code implementation brief

> Language: Bulgarian explanations; preserve English UiPath activity names, properties, expressions and code. Scope: beginner to first reliable automation. Reference baseline: UiPath Studio / StudioX 2024.10, Modern activities where specified. UI labels may differ by package and version. This is a personal quick-reference, not a transcript or a complete training exercise.

## PART A — INSTRUCTIONS FOR GITHUB COPILOT AGENT (READ FIRST)

You are working in my existing Personal Knowledge Hub repository in VS Code. Your task is to **integrate the content in Part B** as a well-organized, searchable UiPath reference section, not to invent or summarize it away.

1. Inspect the actual repository structure, navigation, content storage format, UI components, styling, and existing search implementation. Do not assume React or a particular framework.
2. Add a top-level **UiPath Automation** category, with the 11 subtopics below. Reuse existing components, colors, responsive behavior, dark/light mode and content conventions. Avoid new dependencies unless necessary.
3. Treat Part B as the authoritative content seed. Transfer all substantive points and short explanations. You may split into Markdown/JSON/data modules as appropriate, but do not embed this entire document as one giant HTML string if the site has a better content model.
4. Each activity should be independently findable by exact English name and tags, with: **What it does / When to use / Important settings / Short example / Common mistake**. Where the source does not support a property name, label it as a general tip, not a confirmed setting.
5. Provide useful anchors, a concise activity index, cross-links, and copy buttons for expressions if the site supports them. The UI should favor compact summaries with expandable details, not walls of text.
6. Preserve all existing Git, Kubernetes and other content. Do not remove or rewrite existing material. Do not restructure the project root as part of this feature.
7. Keep company-specific identifiers, employee names, tenant links, credentials, screenshots, internal meeting recordings, internal workflow paths and internal operational details OUT of any publicly hosted site. Do not fetch or publish corporate files. All examples below are generic and synthetic.
8. Distinguish Modern StudioX Excel activities from Workbook/Classic variants. Do not merge properties from different activities. Do not imply all versions expose identical UI options.
9. Source links are supplied in Part C. Link to official UiPath documentation from relevant articles where useful. Do not claim a claim is officially verified unless the cited documentation supports it.
10. Implement and test local navigation, search, responsive layout, code copy, and existing pages. Report changed files and test results. Do not commit, push or deploy without my approval. If a change would overwrite user content, stop and ask first.
11. Speak to me in Bulgarian. Use English for code and UiPath terminology.

### Required navigation
1. Getting Started
2. Studio Interface
3. Variables & Expressions
4. Logic & Control Flow
5. Excel & CSV Automation
6. UI & Browser Automation
7. Outlook Automation
8. Word & File Automation
9. Debugging & Troubleshooting
10. Best Practices
11. Orchestrator Basics

---

## PART B — KNOWLEDGE CONTENT

### 1. Getting Started
**UiPath Studio / StudioX**: среда за изграждане и тестване на workflows. **UiPath Assistant**: стартира предоставени на потребителя автоматизации. **Orchestrator**: централно управление на processes, jobs, logs, assets и permissions. **Activity**: готов блок за действие. **Scope / resource activity**: контекст, например кой Excel файл или браузър използваш.

**Първи проект:** Home / New / Blank Task (етикетите зависят от версията) → име и местоположение → Windows compatibility според изискванията → добави Activities → Run/Debug → провери Output и резултата. Не смесвай Windows, Windows-Legacy и Cross-platform примери без проверка на съвместимостта.

**Кога да използваш UI clicks?** Предпочети специализирани Excel/Outlook/Word activities или поддържана API/integration, когато са налични. UI Automation е полезна за приложения без подходяща интеграция, но selectors и екранни промени могат да я направят по-крехка.

**Избор на задача:** Повтаряща се, цифрова, основана на ясни if/then правила, достатъчно честа, стабилна и с проверим резултат. Опиши HumanPath (какво правиш ръчно) и RobotPath (конкретни robot steps). Не автоматизирай решения, които изискват неописана човешка преценка.

### 2. Studio Interface — button dictionary
| UI element | Кратко обяснение |
|---|---|
| Activities | Намери готова Activity по име. |
| Designer | Подреди действията в правилния ред и Scope. |
| Plus (+) | Добави действие или избери ресурс/променлива според контекста. |
| Data Manager | Variables, arguments и ресурси. |
| Properties | Настройки на избраната Activity. |
| Output | Логове, предупреждения и грешки. |
| Project Notebook | Excel-based помощни формули в StudioX. |
| Indicate in Excel | Посочи клетка/диапазон в Excel и Confirm. |
| Indicate target on screen | Посочи UI елемент в приложение/браузър. |
| Validate | Провери дали target/selector се разпознава. |
| Expression Editor | VB expressions, variables, functions. |
| Text Builder | Въвеждане на обикновен текст; не бъркай с expression string literal. |
| Run | Изпълни workflow. |
| Debug | Изпълни с инструменти за диагностика. |
| Disable Activity | Временно изключи действие от изпълнение. |

**Важно:** В Text Builder текстът се въвежда като текст; в Expression Editor string literal изисква кавички. Не копирай произволно пътища между двата режима.

### 3. Variables & Expressions
| Item | Purpose | Quick example / note |
|---|---|---|
| String | Текст | Име, subject, path. |
| Int32 | Цяло число | Брой редове. |
| Double / Decimal | Десетично число | Суми; Decimal често е по-подходящ за пари. |
| Boolean | True/False | FolderExists. |
| DateTime | Дата и час | DateTime.Now. |
| DataTable | Таблица в паметта | Read Range output. |
| Array | Множество стойности | Елементи от един тип. |
| Assign | Присвоява стойност | Path variable, counter. |
| Argument | Данни между workflows | In / Out / InOut. |
| Variable Scope | Къде е видима променливата | Main или вложен container. |

**Expression reference (VB.NET-style, verify types and nulls):**
- `value.ToString` — превръща стойност в текст, но не е безопасно при Nothing без проверка.
- `text.Substring(0, 1)` — първи символ; изисква непразен string.
- `text.ToLower` / `text.ToUpper` — регистър на буквите.
- `text.Trim` — премахва водещи и крайни интервали.
- `text.Contains("abc")` — проверява за подниз.
- `text.Replace("old", "new")` — заменя текст.
- `text.Split("-"c)` — разделя по символ в VB.NET.
- `DateTime.Now.ToString("yyyy-MM-dd")` — дата за име на папка.
- `Environment.NewLine` — нов ред.
- `CurrentRow("ColumnName").ToString` — стойност от колона по точно име; провери интервали в headers.
- `CurrentRow.ByIndex(1).ToString` — пример за StudioX row API, индекс 1 означава втора колона; не го смесвай с DataRow syntax.
- `dt.Rows.Count` — брой редове в DataTable.

**Чести капани:** Неправилен тип, `Nothing`, празен текст при Substring, невалиден DateTime формат, скрит интервал в името на колона, неподходящ Variable Scope. Не използвай учебни пароли като реален credential-generation механизъм; използвай одобрен security process.

### 4. Logic & Control Flow
| Activity | Кога |
|---|---|
| If | Два клона според Boolean условие. |
| Switch | Няколко клона по стойност. |
| For Each | Обхождане на колекция. |
| For Each Row in Data Table | Редовете на DataTable. |
| For Each Excel Row | Редове от Excel resource. |
| While | Повтаря, докато условието е True. |
| Do While | Изпълнява поне веднъж, после проверява. |
| Break | Излиза от цикъл. |
| Continue | Пропуска остатъка от текущата итерация. |
| Try Catch | Прихваща зададени exceptions. |
| Retry Scope | Повторни опити при неуспех/неизпълнено условие. |

**Кратък пример:** Ако редът е празен, пропусни го или прекрати цикъла само ако е сигурно, че това е край на данните. Ако данните могат да имат празни междинни редове, `Break` може да изгуби записи. След submit провери потвърждението, преди да преминеш нататък.

### 5. Excel & CSV Automation
**Modern StudioX Excel activities:**
| Activity | What it does | Important settings / warning |
|---|---|---|
| Use Excel File | Ресурс за workbook | Excel file, Reference as, Save changes, Create if not exists; грешен път може да създаде празен файл. |
| Read Cell Value | Прочита клетка | Cell, Save to; formatted vs raw output според activity. |
| Write Cell | Записва стойност или формула | What to write, Where to write; може да презапише съдържание. |
| Read Range (Modern / ReadRangeX) | Чете диапазон в DataTable | Range, Has headers, Visible rows only, Save to, Read formatting. |
| Write DataTable to Excel | Записва DataTable | Целева sheet/range; провери overwrite behavior. |
| For Each Excel Row | Цикъл по Excel rows | Източник, CurrentRow, headers. |
| Filter Data Table | Филтрира DataTable в паметта | Не е същото като Excel Filter. |
| Filter | Филтрира в Excel | Скрива редове; не ги изтрива. |
| Sort Range | Сортира диапазон | Column, order. |
| Insert Sheet | Добавя sheet | Грешка при вече съществуващо име. |
| Save Excel File As / As PDF | Запазва копие/PDF | Изпълни след промените; провери overwrite. |

**Разграничение:** `Read Range Workbook` (`UiPath.Excel.Activities.ReadRange`) е различна activity от Modern `Read Range` (`UiPath.Excel.Activities.Business.ReadRangeX`). Workbook вариантът има `SheetName`, `Range`, `AddHeaders`, `PreserveFormat`; не му приписвай `Visible rows only` от Modern. Modern `Read Range` поддържа `Has headers`, `Visible rows only`, `Read formatting`; за performance документацията препоръчва Raw Value и Visible rows only изключено, когато е приложимо.

**Растящи данни:** Предпочитай именувана Excel Table пред фиксиран `A1:F20`, когато нови редове се добавят. Ако четеш целия sheet, внимавай за totals/footer под данните. Проверявай броя на редовете с Log Message.

**CSV:**
| Activity/setting | Purpose |
|---|---|
| Read CSV | Зарежда CSV в DataTable. |
| Delimiter | Точният разделител (`;` или `,`); грешен delimiter може да слее колони. |
| Has headers | Първият ред е заглавия. |
| Encoding | Правилно разчитане на символи, например UTF-8. |
| For Each Row in Data Table | Обхожда редовете. |
| Write CSV | Записва DataTable; провери Write/Append и headers. |

**Съвет:** Не отваряй и запазвай CSV през Excel, ако това може да промени дата, separator или encoding. Работи върху копие и валидирай резултата.

### 6. UI & Browser Automation
| Activity | Purpose | Tip |
|---|---|---|
| Use Application/Browser | Свързва UI activities с приложение/tab | Indicate application; scope settings и input mode. |
| Click | Натиска бутон/link | Verify execution, ако е налично. |
| Type Into | Въвежда текст | Използвай dynamic values; Empty field/clear before typing при нужда. |
| Select Item | Избира dropdown item | Текстът трябва да съвпада с опцията. |
| Get Text | Прочита текст от UI | Проверявай target и output. |
| Check App State | Разклонява според появата/липсата на елемент | Target appears / does not appear; предпочитай пред сляп Delay. |
| App/Web Recorder | Генерира първа версия на UI actions | Провери hardcoded values, duplicate clicks и selectors. |
| Table Extraction | Извлича структурирани данни от UI | Проверявай pagination и completeness. |

**Selectors:** Strict selector използва конкретни атрибути; Fuzzy selector допуска вариации; Anchor използва близък ориентир; Validate проверява target. При `Element not found`: провери дали приложението е отворено, елементът е видим, selector е актуален, прозорецът е правилен, и дали има нужда от Check App State/timeout.

**Input modes:**
- Hardware Events: реални mouse/keyboard events; foreground, не е background.
- Simulate: бърз background подход при поддържани приложения; може да не поддържа специални hotkeys.
- Chromium API: Chrome/Edge web elements, background; не работи с browser chrome / non-page popups.
- Window Messages: Windows messages, предимно desktop applications, background където се поддържа.
- Background mode в Use Application/Browser може автоматично да избира Simulate/Chromium API. Избери метод след реален тест; няма универсален за всяко приложение.

**Browser setup:** Инсталирай/активирай подходящото UiPath browser extension за extension-based automation. За локални HTML файлове може да е нужно Allow access to file URLs. В по-нови версии има и други browser automation modes, така че не твърди, че extension е задължително във всеки режим.

### 7. Outlook Automation
| Activity | Purpose | Key notes |
|---|---|---|
| Use Desktop Outlook App | Избира Outlook account | Проверка за съвместимост с Classic Outlook/пакет. |
| For Each Email | Обхожда съобщения | Folder, Unread only, With attachments only, filters. |
| Save Email Attachments | Запазва attachments | CurrentMail, destination, filename filter `*.pdf`. |
| Reply to Email | Отговаря | Save as draft при тест. |
| Send Email | Подготвя/изпраща съобщение | Първо тествай като draft; не изпращай реални имейли без одобрение. |
| Mark Email as Read/Unread | Променя read state | След успешна обработка. |
| Move Email | Премества съобщение | Processed folder, за намаляване на повторна обработка. |

**Reliability:** Филтрирай само нужните съобщения; пази trace на обработените; премествай едва след успешно запазване/обработка. `Unread only` само по себе си не е абсолютна гаранция за idempotency. Избягвай credentials и лични данни в логовете.

### 8. Word & File Automation
**Word:** `Word Application Scope` свързва с шаблон; `Replace Text` заменя точно съвпадащи placeholders; `Add Picture` вмъква изображение (може спрямо bookmark); `Append Text` добавя текст; `Save Document As` създава нов документ; `Save Document as PDF` експортира. Пази оригиналния template с подходящи autosave настройки; проверявай placeholder whitespace и реалния път до Word, не Excel файл.

**Files:**
| Activity | Purpose / warning |
|---|---|
| For Each File in Folder | Обхожда файлове; filters и subfolders според activity. |
| Folder Exists | Boolean проверка. |
| Create Folder | Създава destination, преди Move File. |
| Rename File | Преименува; повторно изпълнение може да добави втори prefix. |
| Move File | Премества файл; провери source/destination и конфликти. |
| Compress/Zip Files | Архивира папка/файлове; провери overwrite. |
| Assign | Дръж повторно използван path на едно място. |

**Съвет:** Използвай `Path.Combine` или еквивалентна безопасна конструкция за пътища, когато е подходящо; избягвай дублирани hardcoded paths. При дата в име на папка използвай формат без недопустими символи.

### 9. Debugging & Troubleshooting
**Shortcuts (Studio 2024.10):** `F5` Debug Project, `Ctrl+F5` Run Project, `F9` Toggle Breakpoint, `F10` Step Over, `F11` Step Into, `Shift+F11` Step Out. `Locals` показва стойности; `Call Stack` показва контекста на изпълнение; `Output` показва logs.

| Symptom | First checks |
|---|---|
| Element not found | Correct tab, selector/anchor, visibility, extension/mode, readiness, timeout. |
| Click does nothing | Input mode, target, verify effect, popup overlay. |
| Excel file in use | Close Excel gracefully; do not indiscriminately Kill Process. |
| Excel values not saved | Save changes, correct workbook, output path, Write Cell target. |
| New rows skipped | Fixed range vs Excel Table. |
| CSV in one column | Delimiter. |
| CSV characters corrupted | Encoding. |
| Date conversion fails | Source format, culture, changed CSV date. |
| Word placeholder unchanged | Exact text, hidden spaces, template path. |
| Move File fails | Destination folder existence, permissions, path conflicts. |
| Repeated email processing | Unread filter, processed folder, idempotency. |
| Empty last row triggers error | Validate rows, skip empty records, stop only at real end. |
| Studio still flags corrected expression | Revalidate, inspect types, recreate problematic activity only if needed, restart Studio. |

**Try Catch nuance:** `Try` runs risky steps; `Catches` handles matching exception types; `Finally` runs after successful Try or handled exception, but not unconditionally under every fatal failure. `ContinueOnError=True` on an activity inside Try may prevent Catch from seeing its exception. Never swallow errors silently: Log Message with safe context and exception details, not secrets.

**Retry Scope nuance:** Configure attempts and interval. Before retrying a Submit/Send/Write, verify whether the prior action already succeeded, otherwise duplicates are possible. Do not blindly retry business-rule errors.

### 10. Best Practices — first reliable automation checklist
1. Identify input, output, owner, expected success criteria.
2. Write HumanPath and RobotPath; one decision per step.
3. Prefer dedicated activities or APIs to UI clicks when practical.
4. Validate input schema, headers, nulls, empty rows and date formats.
5. Store reusable paths/settings in variables; never hardcode credentials.
6. Keep activities in correct resource scope and use descriptive names.
7. Add meaningful logs at start, key milestones, error and end; never log passwords or personal data.
8. Verify effect after UI actions; prefer Check App State over fixed Delay.
9. Handle expected errors with Try Catch and bounded retries.
10. Make repeated runs safe: avoid duplicate emails, records, prefixes and overwrites.
11. Preserve original files/templates, use backups and test copies.
12. Test success, missing file, empty data, locked file, wrong selector, and rerun scenarios.
13. Prefer graceful application close before Kill Process; Kill Process is a last resort and can lose unsaved work.
14. Keep sensitive internal configuration and meeting content off public GitHub Pages.
15. Document package/version differences and validate after upgrades.

### 11. Orchestrator Basics
| Area | Meaning / use |
|---|---|
| Folders | Organize processes and permissions. |
| Processes / Packages | Published automation and its version. |
| Jobs | Each execution, status, start/end, machine/account context. |
| Logs | Diagnostic events and error messages. |
| Assets | Shared configuration and securely managed credentials where supported. |
| Storage Buckets | Input/output and artifacts depending on configuration. |
| Triggers | Scheduled/event-driven starts where configured. |
| Screenshots/Recordings | Troubleshooting evidence where enabled and authorized. |

**Incident triage:** Check correct folder → Jobs status → Logs → authorized screenshots/recording → related asset/configuration → fix and test → document resolution. Do not publish real incident, tenant, account or asset details on the personal public website.

---

## PART C — OFFICIAL DOCUMENTATION LINKS (FOR SITE SOURCE LINKS)
- StudioX Automation Basics (2024.10): https://docs.uipath.com/studiox/standalone/2024.10/user-guide/automation-basics
- StudioX Excel Automation (2024.10): https://docs.uipath.com/studiox/standalone/2024.10/user-guide/excel-automation
- Modern Read Range: https://docs.uipath.com/activities/other/latest/productivity/read-range-x
- Read Range Workbook: https://docs.uipath.com/activities/other/latest/productivity/read-range
- StudioX Data Manager: https://docs.uipath.com/studiox/standalone/2024.10/user-guide/managing-your-project-data
- Studio Arguments: https://docs.uipath.com/studio/standalone/2024.10/user-guide/managing-arguments
- UI Input Methods: https://docs.uipath.com/activities/other/latest/ui-automation/input-methods
- Chromium API: https://docs.uipath.com/activities/other/latest/ui-automation/chromium-api
- StudioX UI Tutorial: https://docs.uipath.com/studiox/standalone/2024.10/user-guide/tutorial-working-with-ui-automation
- Studio Debugging: https://docs.uipath.com/studio/standalone/2024.10/user-guide/about-debugging
- Studio Debugging Actions: https://docs.uipath.com/studio/standalone/2024.10/user-guide/debugging-actions
- Try Catch: https://docs.uipath.com/activities/other/latest/workflow/try-catch
- Retry Scope: https://docs.uipath.com/activities/other/latest/workflow/retry-scope
- UI Activities Properties: https://docs.uipath.com/activities/other/latest/ui-automation/ui-activities-properties

## PART D — ACCEPTANCE CRITERIA
- All 11 sections are reachable through existing navigation and search.
- Each key Activity is searchable by exact English name and has a short Bulgarian explanation.
- No full course-specific exercises, personal names, tenant details, credentials, internal meeting links, or corporate files are published.
- Modern/Workbook/Classic differences are clearly labeled.
- Code/expression snippets can be copied if the site has a copy feature; otherwise provide readable plain code formatting.
- Existing Git/Kubernetes articles still work, and no existing files are deleted.
- The site works on desktop and mobile, including dark/light mode if already implemented.
- No deployment, commit or push without explicit approval.
- Agent reports what changed, what was tested and what remains uncertain.
