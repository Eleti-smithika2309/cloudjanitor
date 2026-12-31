import { formatCurrency } from "../utils/calculations.js";

export default function Dashboard({ summary, overdueItems }) {
  const { total, active, overdue, waste } = summary;

  return (
    <div>
      <div className="summary-grid">
        <div className="stat total">
          <div className="value">{total}</div>
          <div className="label">Total Resources</div>
        </div>
        <div className="stat active">
          <div className="value">{active}</div>
          <div className="label">Active</div>
        </div>
        <div className="stat overdue">
          <div className="value">{overdue}</div>
          <div className="label">Overdue</div>
        </div>
        <div className="stat waste">
          <div className="value">{formatCurrency(waste)}</div>
          <div className="label">Estimated Waste</div>
        </div>
      </div>

        <div className="card" style={{ marginTop: "1.5rem" }}>
        <div className="section-title">Overdue Resources</div>
        {overdueItems.length === 0 ? (
          <div className="empty" style={{ padding: "1.5rem" }}>
            No overdue resources. All clear!
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Owner</th>
                <th>Type</th>
                <th>Daily Cost</th>
                <th>Expires On</th>
                <th>Days Overdue</th>
                <th>Waste</th>
              </tr>
            </thead>
            <tbody>
              {overdueItems.map((item) => (
                <tr key={item._id}>
                  <td>{item.name}</td>
                  <td>{item.owner}</td>
                  <td>
                    <span className={`type-badge type-${item.type.toLowerCase()}`}>{item.type}</span>
                  </td>
                  <td>{formatCurrency(item.dailyCost)}</td>
                  <td>{new Date(item.expiresOn).toLocaleDateString("en-IN", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}</td>
                  <td>{item.daysOverdue}</td>
                  <td className="waste-cell">{formatCurrency(item.waste)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
