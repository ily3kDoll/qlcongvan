import {
  AlignmentType,
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType
} from 'docx'

export type DocxField = [label: string, value: unknown]

export const downloadDocx = async (
  title: string,
  subtitle: string,
  fields: DocxField[],
  fileName: string
): Promise<void> => {
  const document = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1134,
              right: 1134,
              bottom: 1134,
              left: 1134
            }
          }
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: title,
                bold: true,
                size: 32,
                font: 'Times New Roman'
              })
            ]
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 360 },
            children: [
              new TextRun({
                text: subtitle,
                size: 28,
                font: 'Times New Roman'
              })
            ]
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: fields.map(
              ([label, value]) =>
                new TableRow({
                  children: [
                    new TableCell({
                      width: { size: 30, type: WidthType.PERCENTAGE },
                      shading: { fill: 'F2F2F2' },
                      children: [
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: label,
                              bold: true,
                              size: 26,
                              font: 'Times New Roman'
                            })
                          ]
                        })
                      ]
                    }),
                    new TableCell({
                      width: { size: 70, type: WidthType.PERCENTAGE },
                      children: [
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: String(value ?? ''),
                              size: 26,
                              font: 'Times New Roman'
                            })
                          ]
                        })
                      ]
                    })
                  ]
                })
            )
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { before: 360 },
            children: [
              new TextRun({
                text: `Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`,
                italics: true,
                size: 26,
                font: 'Times New Roman'
              })
            ]
          })
        ]
      }
    ]
  })

  const blob = await Packer.toBlob(document)
  const url = URL.createObjectURL(blob)
  const link = window.document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
