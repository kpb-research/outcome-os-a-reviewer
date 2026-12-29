"""Small deterministic, editable Word handoffs. No external templates or fields."""
from xml.sax.saxutils import escape
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from io import BytesIO
from decisions import RULES

def paragraph(text, size=21, bold=False, color='142D3A', before=0, after=80):
    run='<w:b/>' if bold else ''
    return (f'<w:p><w:pPr><w:spacing w:before="{before}" w:after="{after}"/></w:pPr>'
            f'<w:r><w:rPr>{run}<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>'
            f'<w:sz w:val="{size}"/><w:color w:val="{color}"/></w:rPr>'
            '<w:t xml:space="preserve">'+escape(text)+'</w:t></w:r></w:p>')

def document(job):
    rule=RULES[job['mode']]
    decision=job['decision']
    blocks=[
        paragraph('FICTIONAL WORK ORDER    /    '+job['id'][:10]+'    /    REVISION '+str(job['revision']),18,True,'22645D'),
        paragraph(rule['title'],36,True),
        paragraph(job['request']),
        paragraph(decision['title'],27,True,'13645C' if decision['status']=='FITS' else '93451B',120),
        paragraph(decision['reason']),
        paragraph("Calculation",22,True,'22645D',110)]
    for row in decision['rows']:
        blocks.append(paragraph(row['label']+'     '+row['display'],21,False,after=35))
    blocks.append(paragraph('Terms used',22,True,'22645D',110))
    blocks.append(paragraph('    ·    '.join(f'{name}  {job["facts"][key]} {unit}'
                            for key,(name,unit,_) in rule['fields'].items()),19))
    blocks.append(paragraph(rule["basis"],19))
    change=job.get('last_change')
    if change:
        blocks.append(paragraph('Latest correction',22,True,'22645D',110))
        blocks.append(paragraph('   ·   '.join(f'{rule["fields"][key][0]} from {a} to {b} {rule["fields"][key][1]}'
                                               for key,(a,b) in change.items())))
    if job['note']:
        blocks.extend([paragraph('Owner note',22,True,'22645D',110), paragraph(job['note'])])
    blocks.append(paragraph('For local review only. No booking, message or payment was made. Changes to this copy require a new review.',17,False,'54636F',100))
    xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    parts={
        '[Content_Types].xml':xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
        '_rels/.rels':xml+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
        'word/document.xml':xml+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+
         ''.join(blocks)+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:bottom="1000" w:right="1100" w:left="1100"/></w:sectPr></w:body></w:document>'}
    buf=BytesIO()
    with ZipFile(buf,'w') as z:
        for name,content in parts.items():
            z.writestr(ZipInfo(name),content.encode(),compress_type=ZIP_DEFLATED)
    return buf.getvalue()
