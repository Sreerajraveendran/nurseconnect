import React, { useState } from 'react';
import { assets } from '../assets/assets';
const PaymentsTable = ({ stripeData }) => {
    const [currentPage, setCurrentPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState('all');

    const itemsPerPage = 15;

    const intents = stripeData?.paymentIntents || [];

    // ✅ Correct filtering
    const filteredIntents = intents.filter((intent) => {
        if (statusFilter === 'all') return true;
        return intent.status === statusFilter;
    });

    const totalPages = Math.ceil(filteredIntents.length / itemsPerPage);

    const paginatedIntents = filteredIntents.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    return (
        <div className="mt-4">
            {/* Filter */}
            <div className="mb-4 flex items-center space-x-2">
                <label className="font-medium text-sm text-gray-700">Filter by Status:</label>
                <select
                    value={statusFilter}
                    onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setCurrentPage(1);
                    }}
                    className="border px-3 py-1 rounded-md text-sm border-blue-200"
                >
                    <option value="all">All</option>
                    <option value="succeeded">Succeeded</option>
                    <option value="requires_payment_method">Pending</option>
                    <option value="failed">Failed</option>
                </select>
            </div>
            <table className="min-w-full border border-gray-300 text-sm">
                <thead className="bg-gray-100">
                    <tr>
                        <th className="border px-4 py-2 max-md:hidden">No</th>
                        <th className="border px-4 py-2">Payment Intent ID</th>
                        <th className="border px-4 py-2">Amount (₹)</th>
                        <th className="border px-4 py-2 max-md:hidden">Currency</th>
                        <th className="border px-4 py-2">Status</th>
                        <th className="border px-4 py-2 max-md:hidden">Description</th>
                        <th className="border px-4 py-2 max-md:hidden">Payment Methods</th>
                        <th className="border px-4 py-2">Created At</th>

                    </tr>
                </thead>
                <tbody>
                    {paginatedIntents.map((intent, index) => (
                        <tr key={intent.id} className="hover:bg-gray-50">
                            <td className="border px-4 py-2 max-md:hidden">
                                {(currentPage - 1) * itemsPerPage + index + 1}
                            </td>
                            <td className="border px-4 py-2">{intent.id}</td>
                            <td className="border px-4 py-2">
                                {(intent.amount / 100).toFixed(2)}
                            </td>
                            <td className="border px-4 py-2 max-md:hidden">{intent.currency.toUpperCase()}</td>
                            <td className="border px-4 py-2">{intent.status}</td>
                            <td className="border px-4 py-2 max-md:hidden">{intent.description || '-'}</td>
                            <td className="border px-4 py-2 max-md:hidden">
                                {intent.payment_method_types?.join(', ')}
                            </td>
                            <td className="border px-4 py-2">
                                {new Date(intent.created * 1000).toLocaleString()}
                            </td>

                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Pagination Controls */}
            <div className="flex justify-center items-center space-x-2 mt-4">
                <button
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50"
                >
                    <img src={assets.left_arrow_icon} alt="" className='py-1' />
                </button>

                {[...Array(totalPages).keys()].map((pageNum) => (
                    <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum + 1)}
                        className={`px-3 py-1 rounded ${currentPage === pageNum + 1
                            ? 'bg-blue-700 text-white'
                            : 'bg-gray-200 hover:bg-gray-300'
                            }`}
                    >
                        {pageNum + 1}
                    </button>
                ))}

                <button
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50"
                >
                    <img src={assets.right_arrow_icon} alt="" className='py-1' />
                </button>
            </div>
        </div>
    );
};

export default PaymentsTable;
