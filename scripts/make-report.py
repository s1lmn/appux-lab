"""Regenerate the sample client PDF with ReportLab and local DejaVu Sans fonts."""
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Paragraph

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "evidence"
FONTS = Path("/usr/share/fonts/truetype/dejavu")
for name, font in [("UX-Body", "DejaVuSans.ttf"), ("UX-Bold", "DejaVuSans-Bold.ttf")]:
    pdfmetrics.registerFont(TTFont(name, str(FONTS / font)))
pdfmetrics.registerFontFamily("UX-Body", normal="UX-Body", bold="UX-Bold")
INK, GRN, SUB, RULE, MINT = map(colors.HexColor, ["#18332B","#205445","#455752","#B3C9C0","#E6EFEB"])
W, H = A4
c = canvas.Canvas(str(OUT / "appux-audit.pdf"), pagesize=A4, invariant=True)
c.setTitle("AppUX Lab — экспертный аудит приложения «Маяк»")
c.setSubject("Экспертный аудиторский отчёт по вымышленному приложению")
c.setAuthor("AppUX Lab")

def paragraph(content, x, top, width, size=10, leading=15, color=INK):
    p = Paragraph(content, ParagraphStyle("base", fontName="UX-Body", fontSize=size, leading=leading, textColor=color, alignment=TA_LEFT))
    _, height = p.wrap(width, 1200)
    p.drawOn(c,x,top-height)
    return top-height

def label(text,x,y,size=9,color=GRN):
    c.setFont("UX-Bold", size)
    c.setFillColor(color)
    c.drawString(x,y,text)

def page(n, title, subtitle):
    c.setFillColor(MINT)
    c.rect(0,H-181,W,181,fill=1,stroke=0)
    label("APPUX LAB  /  ЭКСПЕРТНЫЙ КЕЙС 01",43,H-42)
    label(title,43,H-102,27)
    paragraph(subtitle,43,H-122,W-86,11,16)
    c.setStrokeColor(RULE)
    c.line(43,54,W-43,54)
    label("Демонстрационный отчёт  •  Срез 17.12.2026",43,35,8,SUB)
    label(f"0{n} / 03",W-88,35,8,SUB)

def picture(name,x,top,width,max_h):
    file = OUT / name
    image = ImageReader(str(file))
    iw, ih = image.getSize()
    scale = min(width/iw,max_h/ih)
    w,h = iw*scale,ih*scale
    c.drawImage(image,x,top-h,width=w,height=h,mask="auto")
    return top-h

page(1,"Аудит записи в мастерскую","«Маяк» — вымышленное приложение. Сравнение исходного интерфейса и исправленной версии на одних и тех же сценариях.")
y=H-218
label("01   Что проверили",43,y,12)
y=paragraph("Запись на диагностику ноутбука, перенос визита и восстановление после отказа при выборе занятого слота. Использованы эвристики Нильсена, разбор маршрутов, отдельные проверки доступности.",43,y-11,W-86)-22
label("02   Результат на контрольном маршруте",43,y,12)
y=paragraph("<b>Перенос: 5 → 4 действия.</b> В исходной версии перенос начинается в журнале. В исправленной нужная кнопка находится на карточке ближайшего визита. В обоих случаях критерий результата — новое время 14:00 видно в журнале.",43,y-11,W-86)-10
y=paragraph("<b>Запись: 3 → 3 действия.</b> Исправление не сокращает путь, но подтверждение содержит дату, время и адрес вместо кода операции.",43,y,W-86)-15
y=picture("move-comparison.png",43,y,W-86,215)
y=paragraph("<b>Рис. 1.</b> Сценарий переноса: карточка активного визита появляется сразу в исправленной версии.",43,y-8,W-86,9,13)-18
paragraph("<b>Ограничение:</b> число действий измерено программно в одном маршруте. Здесь нет результатов пользовательского исследования, конверсии, экономии времени или коммерческого внедрения.",43,y,W-86,9,13,SUB)
c.showPage()

page(2,"Реестр замечаний","P1 — действие теряется или задача прерывается. P2 — растёт неопределённость либо возникает барьер доступности. P3 — лишнее действие без потери результата.")
rows = [
    ("UX-01", "P1", "Навигация", "«Операции» не обещают запись. Назвать кнопку «Записаться на ремонт»; проверить открытие выбора времени этой кнопкой."),
    ("UX-02", "P2", "Обратная связь", "После успеха показан только код. Подтверждение должно включать время, дату, услугу и адрес."),
    ("UX-03", "P1", "Перенос", "Перенос спрятан в журнале. Карточка активной записи должна открывать перенос напрямую; проверить сохранение 14:00."),
    ("UX-04", "P1", "Восстановление", "Ошибка 409 не объясняет выход. Вывести причину, отключить 11:30 и предложить 14:00; убедиться, что запись завершается."),
    ("UX-05", "P2", "Доступность", "Ошибка не получает фокус и не имеет семантики статуса. В исправленной версии проверить фокус на тексте с ролью alert."),
    ("UX-06", "P2", "Понятность слота", "1130 выглядит как код. Вернуть формат 11:30, имя группы и состояние выбранной кнопки."),
    ("UX-07", "P3", "Контекст визита", "Нет времени активного визита на главной. Показать карточку: исходные 09:00 видны без дополнительных нажатий."),
]
y = H-211
for n, severity, title, contents in rows:
    c.setStrokeColor(RULE)
    c.line(43,y+8,W-43,y+8)
    label(f"{n}  {severity}",43,y-6,9)
    label(title,138,y-6,10)
    bottom=paragraph(contents,138,y-13,W-181,9,13)
    y=bottom-17
paragraph("<b>Рекомендуемая последовательность:</b> закрыть P1 (доступность функций и отказ), затем P2 (доступность/обратная связь), затем P3. Правки на демонстрационном стенде уже реализованы.",43,y-4,W-86,9,13,SUB)
c.showPage()

page(3,"Доказательства","Скриншоты сняты с работающей демоверсии проекта. Навигация, состояния, карта сценариев и отчёт используют одну модель.")
y=picture("recover-comparison.png",43,H-207,W-86,275)
y=paragraph("<b>Рис. 2.</b> Идентичный конфликт 11:30. Слева — непрозрачный код; справа — объяснение, недоступное время и подсказка 14:00.",43,y-8,W-86,9,13)-19
label("Верификация",43,y,12)
y=paragraph("5 тестов модели переходов, 9 браузерных тестов в Chromium. Адаптивность: 320, 375, 768 и 1280 CSS px. Автоматический axe-core анализ 4 состояний без выявленных нарушений проверяемого набора. Прогон клавиатуры и фокуса на сообщении об ошибке. Устройства и программы экранного доступа физически не проверялись.",43,y-11,W-86,9,13)-22
label("Для реального продукта",43,y,12)
y=paragraph("Проверить живой календарь и повторную выдачу слота, провести модерируемые тесты с посетителями и отдельно оценить доступность с VoiceOver/NVDA. После внедрения сравнить завершение записи, возвраты к выбору времени и ошибки.",43,y-11,W-86,9,13)-17
paragraph('Методика: <link href="https://www.nngroup.com/articles/ten-usability-heuristics/" color="#205445"><u>Эвристики Якоба Нильсена</u></link> • <link href="https://www.w3.org/TR/WCAG22/" color="#205445"><u>WCAG 2.2 W3C</u></link>.',43,y,W-86,8,13,SUB)
c.showPage()
c.save()
