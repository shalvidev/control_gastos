const PDFDocument = require('pdfkit');
const ReportGeneratorPort = require('../../../domain/ports/report-generator.port');

const COLOR_PRIMARIO = '#2563eb';
const COLOR_OSCURO = '#0f172a';
const COLOR_TEXTO = '#334155';
const COLOR_MUTED = '#64748b';
const COLOR_BORDE = '#e2e8f0';
const COLOR_FONDO_SUAVE = '#f8fafc';
const COLOR_FONDO_AZUL = '#eff6ff';

function formatearMoneda(valor) {
    const num = Number(valor || 0);
    return `$${num.toLocaleString('es-MX', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function formatearFechaHora(fecha) {
    const date = fecha instanceof Date ? fecha : new Date(fecha);
    if (Number.isNaN(date.getTime())) {
        return '-';
    }
    const dia = String(date.getDate()).padStart(2, '0');
    const mes = String(date.getMonth() + 1).padStart(2, '0');
    const anio = date.getFullYear();
    const horas = String(date.getHours()).padStart(2, '0');
    const minutos = String(date.getMinutes()).padStart(2, '0');
    return `${dia}/${mes}/${anio} ${horas}:${minutos}`;
}

function formatearFechaGasto(valor) {
    if (!valor) return '-';
    if (typeof valor === 'string') {
        const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor.trim());
        if (match) {
            return `${match[3]}/${match[2]}/${match[1]}`;
        }
    }
    const date = valor instanceof Date ? valor : new Date(valor);
    if (Number.isNaN(date.getTime())) {
        return '-';
    }
    const dia = String(date.getDate()).padStart(2, '0');
    const mes = String(date.getMonth() + 1).padStart(2, '0');
    const anio = date.getFullYear();
    return `${dia}/${mes}/${anio}`;
}

// Helvetica estándar de PDF usa WinAnsiEncoding: reemplaza caracteres fuera de rango para evitar símbolos rotos.
function limpiarTextoPdf(valor) {
    if (valor === null || valor === undefined) return '';
    return String(valor)
        .replace(/[\r\n\t]+/g, ' ')
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2013\u2014]/g, '-')
        .replace(/\u2026/g, '...')
        .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
        .trim();
}

class PdfkitReportGenerator extends ReportGeneratorPort {
    async generarReporteGastosPdf({ usuario, reporte, generadoEn = new Date() }) {
        return new Promise((resolve, reject) => {
            const margin = 44;
            const doc = new PDFDocument({
                size: 'LETTER',
                margins: { top: margin, bottom: 52, left: margin, right: margin },
                bufferPages: true,
                info: {
                    Title: `Reporte de Gastos ${reporte.tipoLabel} (${reporte.etiquetaPeriodo})`,
                    Author: 'Control de Gastos',
                    Subject: 'Reporte de gastos por periodo'
                }
            });

            const chunks = [];
            doc.on('data', chunk => chunks.push(chunk));
            doc.on('end', () => resolve(Buffer.concat(chunks)));
            doc.on('error', reject);

            const pageWidth = doc.page.width;
            const contentWidth = pageWidth - margin * 2;
            const bottomLimit = doc.page.height - 58;

            // Encabezado superior con barra azul
            doc.rect(0, 0, pageWidth, 86).fill(COLOR_PRIMARIO);

            doc.fillColor('#ffffff')
                .font('Helvetica-Bold')
                .fontSize(20)
                .text('Control de Gastos', margin, 24, { width: contentWidth - 150 });

            doc.fillColor('#dbeafe')
                .font('Helvetica')
                .fontSize(11)
                .text(`Reporte de Gastos - ${limpiarTextoPdf(reporte.tipoLabel)}`, margin, 50, {
                    width: contentWidth - 150
                });

            doc.fillColor('#ffffff')
                .font('Helvetica-Bold')
                .fontSize(10)
                .text('PERIODO', pageWidth - margin - 160, 26, { width: 160, align: 'right' });

            doc.fillColor('#dbeafe')
                .font('Helvetica')
                .fontSize(10)
                .text(limpiarTextoPdf(reporte.etiquetaPeriodo), pageWidth - margin - 160, 42, {
                    width: 160,
                    align: 'right'
                });

            // Información del usuario y generación
            let y = 104;
            doc.roundedRect(margin, y, contentWidth, 44, 6)
                .fillAndStroke(COLOR_FONDO_SUAVE, COLOR_BORDE);

            const nombreSeguro = limpiarTextoPdf(usuario?.nombre || 'Usuario');
            const emailSeguro = limpiarTextoPdf(usuario?.email || '');

            doc.fillColor(COLOR_MUTED)
                .font('Helvetica-Bold')
                .fontSize(8)
                .text('USUARIO', margin + 12, y + 9);

            doc.fillColor(COLOR_OSCURO)
                .font('Helvetica-Bold')
                .fontSize(10)
                .text(nombreSeguro, margin + 12, y + 20, { width: contentWidth * 0.55 - 12 });

            if (emailSeguro) {
                doc.fillColor(COLOR_MUTED)
                    .font('Helvetica')
                    .fontSize(8.5)
                    .text(emailSeguro, margin + 12, y + 32, {
                        width: contentWidth * 0.55 - 12,
                        ellipsis: true
                    });
            }

            doc.fillColor(COLOR_MUTED)
                .font('Helvetica-Bold')
                .fontSize(8)
                .text('FECHA DE GENERACIÓN', margin + contentWidth * 0.55, y + 9, {
                    width: contentWidth * 0.45 - 12,
                    align: 'right'
                });

            doc.fillColor(COLOR_OSCURO)
                .font('Helvetica')
                .fontSize(9.5)
                .text(formatearFechaHora(generadoEn), margin + contentWidth * 0.55, y + 22, {
                    width: contentWidth * 0.45 - 12,
                    align: 'right'
                });

            // Tarjetas de resumen
            y += 58;
            const gap = 12;
            const cardWidth = (contentWidth - gap * 2) / 3;
            const cards = [
                {
                    titulo: 'TOTAL DEL PERIODO',
                    valor: `${formatearMoneda(reporte.resumen.totalMonto)} MXN`,
                    color: COLOR_PRIMARIO
                },
                {
                    titulo: 'REGISTROS',
                    valor: String(reporte.resumen.totalRegistros),
                    color: COLOR_OSCURO
                },
                {
                    titulo: 'PROMEDIO POR GASTO',
                    valor: `${formatearMoneda(reporte.resumen.promedioMonto)} MXN`,
                    color: COLOR_OSCURO
                }
            ];

            cards.forEach((card, idx) => {
                const x = margin + idx * (cardWidth + gap);
                doc.roundedRect(x, y, cardWidth, 54, 6)
                    .fillAndStroke('#ffffff', COLOR_BORDE);

                doc.fillColor(COLOR_MUTED)
                    .font('Helvetica-Bold')
                    .fontSize(7.5)
                    .text(card.titulo, x + 12, y + 11, { width: cardWidth - 24 });

                doc.fillColor(card.color)
                    .font('Helvetica-Bold')
                    .fontSize(13.5)
                    .text(card.valor, x + 12, y + 26, { width: cardWidth - 24 });
            });

            // Título de tabla
            y += 72;
            doc.fillColor(COLOR_OSCURO)
                .font('Helvetica-Bold')
                .fontSize(12)
                .text('Detalle de gastos', margin, y);

            y += 20;

            const colFechaX = margin;
            const colFechaW = 72;
            const colProductoX = colFechaX + colFechaW;
            const colProductoW = 152;
            const colDescX = colProductoX + colProductoW;
            const colDescW = contentWidth - colFechaW - colProductoW - 92;
            const colMontoX = colDescX + colDescW;
            const colMontoW = 92;

            const dibujarEncabezadoTabla = (posY) => {
                doc.rect(margin, posY, contentWidth, 24).fill(COLOR_OSCURO);
                doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8.5);
                doc.text('FECHA', colFechaX + 8, posY + 8, { width: colFechaW - 12 });
                doc.text('PRODUCTO', colProductoX + 6, posY + 8, { width: colProductoW - 12 });
                doc.text('DESCRIPCIÓN', colDescX + 6, posY + 8, { width: colDescW - 12 });
                doc.text('MONTO (MXN)', colMontoX + 4, posY + 8, {
                    width: colMontoW - 12,
                    align: 'right'
                });
                return posY + 24;
            };

            if (!reporte.items || reporte.items.length === 0) {
                doc.roundedRect(margin, y, contentWidth, 64, 6)
                    .fillAndStroke(COLOR_FONDO_SUAVE, COLOR_BORDE);

                doc.fillColor(COLOR_MUTED)
                    .font('Helvetica')
                    .fontSize(10.5)
                    .text(
                        'No se encontraron gastos registrados en el periodo seleccionado.',
                        margin + 16,
                        y + 25,
                        { width: contentWidth - 32, align: 'center' }
                    );
            } else {
                y = dibujarEncabezadoTabla(y);

                reporte.items.forEach((item, index) => {
                    const fechaTexto = formatearFechaGasto(item.fecha_registro);
                    const productoTexto = limpiarTextoPdf(item.producto || '-');
                    const descTexto = limpiarTextoPdf(item.descripcion) || 'Sin descripción';
                    const montoTexto = formatearMoneda(item.precio);

                    doc.font('Helvetica').fontSize(8.8);
                    const hProducto = doc.heightOfString(productoTexto, { width: colProductoW - 12 });
                    const hDesc = doc.heightOfString(descTexto, { width: colDescW - 12 });
                    const rowHeight = Math.max(24, Math.max(hProducto, hDesc) + 12);

                    if (y + rowHeight > bottomLimit) {
                        doc.addPage();
                        y = margin;
                        y = dibujarEncabezadoTabla(y);
                    }

                    if (index % 2 === 1) {
                        doc.rect(margin, y, contentWidth, rowHeight).fill(COLOR_FONDO_SUAVE);
                    }

                    doc.moveTo(margin, y + rowHeight)
                        .lineTo(margin + contentWidth, y + rowHeight)
                        .strokeColor(COLOR_BORDE)
                        .lineWidth(0.5)
                        .stroke();

                    const textY = y + 7;
                    doc.fillColor(COLOR_MUTED)
                        .font('Helvetica')
                        .fontSize(8.5)
                        .text(fechaTexto, colFechaX + 8, textY, { width: colFechaW - 12 });

                    doc.fillColor(COLOR_OSCURO)
                        .font('Helvetica-Bold')
                        .fontSize(8.8)
                        .text(productoTexto, colProductoX + 6, textY, { width: colProductoW - 12 });

                    doc.fillColor(COLOR_TEXTO)
                        .font('Helvetica')
                        .fontSize(8.6)
                        .text(descTexto, colDescX + 6, textY, { width: colDescW - 12 });

                    doc.fillColor(COLOR_OSCURO)
                        .font('Helvetica-Bold')
                        .fontSize(8.8)
                        .text(montoTexto, colMontoX + 4, textY, {
                            width: colMontoW - 12,
                            align: 'right'
                        });

                    y += rowHeight;
                });

                // Fila de total
                if (y + 30 > bottomLimit) {
                    doc.addPage();
                    y = margin;
                }

                doc.rect(margin, y, contentWidth, 28)
                    .fillAndStroke(COLOR_FONDO_AZUL, '#bfdbfe');

                doc.fillColor(COLOR_PRIMARIO)
                    .font('Helvetica-Bold')
                    .fontSize(9.5)
                    .text(
                        `TOTAL (${reporte.resumen.totalRegistros} ${reporte.resumen.totalRegistros === 1 ? 'registro' : 'registros'})`,
                        colFechaX + 8,
                        y + 9,
                        { width: colFechaW + colProductoW + colDescW - 8 }
                    );

                doc.fillColor(COLOR_PRIMARIO)
                    .font('Helvetica-Bold')
                    .fontSize(10.5)
                    .text(
                        `${formatearMoneda(reporte.resumen.totalMonto)} MXN`,
                        colMontoX - 24,
                        y + 8,
                        { width: colMontoW + 16, align: 'right' }
                    );
            }

            // Pie de página en todas las páginas
            const rango = doc.bufferedPageRange();
            const totalPaginas = rango.count;
            for (let i = 0; i < totalPaginas; i++) {
                doc.switchToPage(rango.start + i);
                const footerY = doc.page.height - 34;

                doc.moveTo(margin, footerY - 6)
                    .lineTo(margin + contentWidth, footerY - 6)
                    .strokeColor(COLOR_BORDE)
                    .lineWidth(0.5)
                    .stroke();

                doc.fillColor(COLOR_MUTED)
                    .font('Helvetica')
                    .fontSize(8)
                    .text(
                        `Control de Gastos | Generado el ${formatearFechaHora(generadoEn)}`,
                        margin,
                        footerY,
                        { width: contentWidth - 90, lineBreak: false }
                    );

                doc.fillColor(COLOR_MUTED)
                    .font('Helvetica')
                    .fontSize(8)
                    .text(
                        `Página ${i + 1} de ${totalPaginas}`,
                        margin + contentWidth - 90,
                        footerY,
                        { width: 90, align: 'right', lineBreak: false }
                    );
            }

            doc.end();
        });
    }
}

module.exports = PdfkitReportGenerator;
