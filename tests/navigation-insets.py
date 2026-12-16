"""Verify navigation geometry with and without a simulated handset safe area."""
import os
import sys
from playwright.sync_api import sync_playwright
from ui_helpers import button, profile, skip_intro

origin = sys.argv[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.environ.get('KEEPI_CHROME'), args=['--no-sandbox']
    )
    for width, height, top, bottom in [(320, 568, 0, 0), (390, 844, 0, 0),
                                       (393, 852, 59, 34), (428, 926, 62, 34)]:
        page = browser.new_page(viewport={'width': width, 'height': height},
                                is_mobile=True, has_touch=True, reduced_motion='reduce')
        page.goto(origin)
        skip_intro(page)
        if top or bottom:
            page.add_style_tag(content=f'.app{{--keepy-safe-top:{top}px;--keepy-safe-bottom:{bottom}px}}')
        nav = page.get_by_role('navigation', name='Основная навигация')
        nav_rect = nav.bounding_box()
        assert abs(nav_rect['y'] + nav_rect['height'] - (height - max(8, bottom))) < 1
        add = button(nav, 'Добавить задачу').bounding_box()
        assert abs(add['y'] + add['height'] - (height - max(8, bottom))) < 1
        bottom_cta = page.locator('.empty-today .bottom button').bounding_box()
        assert bottom_cta['y'] + bottom_cta['height'] < nav_rect['y'] - 4
        profile(page)
        page.locator('.profile-tiles button').filter(has_text='Тон').click()
        head = page.locator('.inner-header').bounding_box()
        assert abs(head['y'] - max(14 if height <= 740 else 20, top + 6)) < 1
        # Very short handsets scroll to the action rather than hiding content.
        page.evaluate('window.scrollTo(0, document.scrollingElement.scrollHeight)')
        finish = button(page, 'Готово').bounding_box()
        assert abs(finish['y'] + finish['height'] - (height - max(12, bottom))) < 1.5, (width, height, finish)
        assert page.evaluate('document.documentElement.scrollWidth') == width
        page.close()
    browser.close()
print('PASS: navigation insets, tabs/FAB, header/CTA, empty-state spacing at four handset sizes')
